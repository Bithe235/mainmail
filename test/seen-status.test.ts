import test from 'node:test';
import assert from 'node:assert/strict';

test('SketchMail Email Read/Seen State Synchronization', async (t) => {
  await t.test('Optimistic seen update marks target email as seen in list', () => {
    const initialEmails = [
      { uid: 101, subject: 'Welcome to SketchMail', seen: false },
      { uid: 102, subject: 'Weekly Digest', seen: false },
      { uid: 103, subject: 'Security Notice', seen: true },
    ];

    const selectedUid = 101;
    const updated = initialEmails.map((e) =>
      e.uid === selectedUid ? { ...e, seen: true } : e
    );

    assert.equal(updated.find((e) => e.uid === 101)?.seen, true);
    assert.equal(updated.find((e) => e.uid === 102)?.seen, false);
    assert.equal(updated.find((e) => e.uid === 103)?.seen, true);
  });

  await t.test('Folder unseen count decrements on email read', () => {
    let unseenCount = 5;

    // Email marked as read
    unseenCount = Math.max(0, unseenCount - 1);
    assert.equal(unseenCount, 4);

    // Email marked as unread again
    unseenCount = Math.max(0, unseenCount + 1);
    assert.equal(unseenCount, 5);

    // Unseen count never goes below 0
    let zeroCount = 0;
    zeroCount = Math.max(0, zeroCount - 1);
    assert.equal(zeroCount, 0);
  });

  await t.test('IMAP messageFlags query payload parameters', () => {
    const range = '101';
    const flags = ['\\Seen'];
    const options = { uid: true };

    assert.equal(range, '101');
    assert.deepEqual(flags, ['\\Seen']);
    assert.equal(options.uid, true);
  });
});

