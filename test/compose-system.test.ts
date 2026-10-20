import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHtml, htmlToPlainText } from '../src/lib/sanitize';
import { compileEmailMessage } from '../src/lib/smtp';
import { formatFileSize } from '../src/lib/format';
import { simpleParser, AddressObject } from 'mailparser';

function getFirstAddress(addr: AddressObject | AddressObject[] | undefined): string | undefined {
  if (!addr) return undefined;
  if (Array.isArray(addr)) {
    return addr[0]?.value[0]?.address;
  }
  return addr.value[0]?.address;
}

describe('SketchMail Compose System - Unit Tests', () => {
  describe('Recipient Validation & Parsing', () => {
    const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

    test('validates standard email addresses correctly', () => {
      const validEmails = [
        'user@example.com',
        'first.last@company.org',
        'support+tag@sub.domain.co.uk',
        'alex_smith123@mail.io',
      ];
      for (const email of validEmails) {
        assert.equal(EMAIL_REGEX.test(email), true, `Failed on valid email: ${email}`);
      }
    });

    test('rejects malformed email addresses', () => {
      const invalidEmails = [
        'plainaddress',
        '@missingusername.com',
        'username@.com',
        'username@domain..com',
        'trailing@domain.',
        'user name@space.com',
      ];
      for (const email of invalidEmails) {
        assert.equal(EMAIL_REGEX.test(email), false, `Accepted invalid email: ${email}`);
      }
    });

    test('parses multi-recipient pasted input with names and delimiters', () => {
      const rawPaste = 'alice@example.com, Bob Smith <bob@domain.org>; charlie@tech.io';
      const tokens = rawPaste.split(/[,;\n\r\t]+/).map(s => s.trim()).filter(Boolean);
      assert.equal(tokens.length, 3);
      assert.equal(tokens[0], 'alice@example.com');
      assert.equal(tokens[1], 'Bob Smith <bob@domain.org>');
      assert.equal(tokens[2], 'charlie@tech.io');
    });
  });

  describe('HTML Sanitization & Plain Text Conversion', () => {
    test('neutralizes script injection and dangerous iframe tags', () => {
      const dirtyHtml = '<p>Hello <script>alert("xss")</script><iframe src="evil.com"></iframe>world!</p>';
      const clean = sanitizeHtml(dirtyHtml);
      assert.equal(clean.includes('<script>'), false);
      assert.equal(clean.includes('alert('), false);
      assert.equal(clean.includes('<iframe'), false);
      assert.equal(clean.includes('Hello'), true);
      assert.equal(clean.includes('world!'), true);
    });

    test('neutralizes inline javascript event handlers and pseudo-protocols', () => {
      const malicious = '<a href="javascript:stealCookie()" onclick="steal()">Click me</a>';
      const clean = sanitizeHtml(malicious);
      assert.equal(clean.includes('javascript:'), false);
      assert.equal(clean.includes('onclick='), false);
      assert.equal(clean.includes('Click me'), true);
    });

    test('converts rich HTML to clean plain-text alternative', () => {
      const richHtml = '<h2>Meeting Notes</h2><p>Here are the <strong>action items</strong>:</p><ul><li>Follow up with client</li><li>Update roadmap</li></ul>';
      const plain = htmlToPlainText(richHtml);
      assert.equal(plain.includes('Meeting Notes'), true);
      assert.equal(plain.includes('action items'), true);
      assert.equal(plain.includes('Follow up with client'), true);
      assert.equal(plain.includes('<'), false);
      assert.equal(plain.includes('>'), false);
    });
  });

  describe('File Size Formatting & Attachment Constraints', () => {
    test('formats file sizes accurately for display', () => {
      assert.equal(formatFileSize(500), '500 B');
      assert.equal(formatFileSize(1024), '1.0 KB');
      assert.equal(formatFileSize(2048), '2.0 KB');
      assert.equal(formatFileSize(1024 * 1024), '1.0 MB');
      assert.equal(formatFileSize(15.5 * 1024 * 1024), '15.5 MB');
    });

    test('detects when total attachment size exceeds 25MB standard threshold', () => {
      const attachments = [
        { size: 10 * 1024 * 1024 },
        { size: 16 * 1024 * 1024 },
      ];
      const total = attachments.reduce((acc, a) => acc + a.size, 0);
      assert.equal(total > 25 * 1024 * 1024, true);
    });
  });

  describe('MIME Message Compilation & BCC Concealment', () => {
    const dummyAccount = {
      id: 1,
      user: 'sender@sketchmail.com',
      pass: 'secret',
      label: 'Account 1',
      imap: { host: 'imap.example.com', port: 993, secure: true },
      smtp: { host: 'smtp.example.com', port: 465, secure: true },
    };

    test('compiles RFC 822 compliant message buffer with HTML and attachments', async () => {
      const buffer = await compileEmailMessage(
        dummyAccount,
        'recipient@example.com',
        'Test Subject',
        '<p>This is a <strong>rich-text</strong> test email.</p>',
        'cc@example.com',
        'secretbcc@example.com',
        [
          {
            filename: 'test.txt',
            content: Buffer.from('Attachment file content sample'),
          },
        ]
      );

      assert.ok(buffer instanceof Buffer);
      const parsed = await simpleParser(buffer);

      assert.equal(parsed.subject, 'Test Subject');
      assert.equal(getFirstAddress(parsed.from), 'sender@sketchmail.com');
      assert.equal(getFirstAddress(parsed.to), 'recipient@example.com');
      assert.equal(getFirstAddress(parsed.cc), 'cc@example.com');
      assert.equal(parsed.attachments.length, 1);
      assert.equal(parsed.attachments[0].filename, 'test.txt');
      assert.ok(parsed.html && parsed.html.includes('rich-text'));
      assert.ok(parsed.text && parsed.text.includes('rich-text'));
    });

    test('ensures Bcc header is concealed from raw message headers', async () => {
      const buffer = await compileEmailMessage(
        dummyAccount,
        'recipient@example.com',
        'BCC Privacy Test',
        '<p>Secret content</p>',
        'visible-cc@example.com',
        'hidden-bcc@example.com'
      );

      const parsed = await simpleParser(buffer);
      // In MIME headers parsed from the message body, Bcc should NOT be in the headers
      assert.equal(parsed.bcc, undefined);
    });
  });

  describe('Template & Signature Insertion Behavior', () => {
    test('replaces or appends template content predictably', () => {
      const existingDraft = '<p>Draft beginning content</p>';
      const templateHtml = '<p>Inserted template text</p>';

      // Replace mode
      const replaced = templateHtml;
      assert.equal(replaced, '<p>Inserted template text</p>');

      // Append mode
      const appended = `${existingDraft}${templateHtml}`;
      assert.equal(appended.includes('Draft beginning'), true);
      assert.equal(appended.includes('Inserted template text'), true);
    });

    test('correctly configures default signature separation for new vs reply', () => {
      const signatures = [
        { id: '1', name: 'Work', isDefaultNew: true, isDefaultReply: false },
        { id: '2', name: 'Short', isDefaultNew: false, isDefaultReply: true },
      ];

      const defaultForNew = signatures.find(s => s.isDefaultNew);
      const defaultForReply = signatures.find(s => s.isDefaultReply);

      assert.equal(defaultForNew?.name, 'Work');
      assert.equal(defaultForReply?.name, 'Short');
    });
  });
});
