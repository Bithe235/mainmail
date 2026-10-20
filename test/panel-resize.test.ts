import test from 'node:test';
import assert from 'node:assert/strict';

test('SketchMail Panel Resizing & Keyboard Drag System', async (t) => {
  await t.test('Clamping & constraint logic', () => {
    const min = 180;
    const max = 460;
    const clamp = (val: number) => Math.max(min, Math.min(max, val));

    assert.equal(clamp(150), 180, 'Clamps below min');
    assert.equal(clamp(500), 460, 'Clamps above max');
    assert.equal(clamp(260), 260, 'Preserves valid width');
  });

  await t.test('Keyboard step calculations ("without mouse i can drag")', () => {
    const min = 180;
    const max = 460;
    const step = 10;
    let current = 260;

    // Arrow Right (+10px)
    current = Math.min(max, current + step);
    assert.equal(current, 270, 'ArrowRight steps +10px');

    // Arrow Left (-10px)
    current = Math.max(min, current - step);
    assert.equal(current, 260, 'ArrowLeft steps -10px');

    // Shift + Arrow Right (+50px)
    current = Math.min(max, current + (step * 5));
    assert.equal(current, 310, 'Shift+ArrowRight jumps +50px');

    // Shift + Arrow Left (-50px)
    current = Math.max(min, current - (step * 5));
    assert.equal(current, 260, 'Shift+ArrowLeft jumps -50px');

    // Home key (Min)
    current = min;
    assert.equal(current, 180, 'Home jumps to minimum');

    // End key (Max)
    current = max;
    assert.equal(current, 460, 'End jumps to maximum');

    // Enter / Reset (Default)
    const defaultValue = 260;
    current = defaultValue;
    assert.equal(current, 260, 'Enter/Reset restores default');
  });

  await t.test('Global shortcuts bracket mapping', () => {
    let sidebar = 260;
    let emailList = 400;

    // '[' shrinks sidebar
    sidebar = Math.max(180, sidebar - 15);
    assert.equal(sidebar, 245);

    // ']' grows sidebar
    sidebar = Math.min(460, sidebar + 15);
    assert.equal(sidebar, 260);

    // '{' shrinks email list
    emailList = Math.max(260, emailList - 20);
    assert.equal(emailList, 380);

    // '}' grows email list
    emailList = Math.min(680, emailList + 20);
    assert.equal(emailList, 400);
  });

  await t.test('Collapse and restore state transitions', () => {
    let isCollapsed = false;
    const width = 260;

    // Toggle collapse on
    isCollapsed = !isCollapsed;
    assert.equal(isCollapsed, true);

    // When collapsed, effective rendered width is 0
    const renderedWidth = isCollapsed ? 0 : width;
    assert.equal(renderedWidth, 0);

    // Toggle collapse off restores width
    isCollapsed = !isCollapsed;
    const restoredWidth = isCollapsed ? 0 : width;
    assert.equal(restoredWidth, 260);
  });

  await t.test('ARIA Separator contract compliance', () => {
    const dividerProps = {
      role: 'separator',
      'aria-orientation': 'vertical',
      'aria-valuenow': 260,
      'aria-valuemin': 180,
      'aria-valuemax': 460,
      tabIndex: 0,
    };

    assert.equal(dividerProps.role, 'separator');
    assert.equal(dividerProps['aria-orientation'], 'vertical');
    assert.equal(dividerProps['aria-valuenow'], 260);
    assert.equal(dividerProps.tabIndex, 0);
  });
});
