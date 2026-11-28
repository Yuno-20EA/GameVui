import { expect, test } from '@playwright/test';

test.describe('IELTS Quest End-to-End Gameplay (Fixture Mode)', () => {
  test('mounts Phaser canvas, plays through Reading arena with WASD/Space typing, highlights evidence, and reaches OutcomeModal', async ({
    page,
  }) => {
    await page.goto('/');

    // Assert Phaser canvas is mounted behind DOM Overlay
    const canvas = page.locator('main canvas');
    await expect(canvas).toBeVisible();

    // Filter to Reading quests and enter Novice Citadel
    await page.getByRole('button', { name: 'reading', exact: true }).click();
    await expect(page.getByText('How Birds Survive and Adapt in Modern Cities')).toBeVisible();
    await page.getByRole('button', { name: 'Enter Arena' }).first().click();

    // Q1: TFNG -> Select FALSE
    await expect(page.getByText('Trial 1 / 3')).toBeVisible();
    await page.getByRole('button', { name: 'FALSE', exact: true }).click();

    // Evidence mark should highlight quote in PassageCodex
    const mark1 = page.locator('aside mark');
    await expect(mark1).toContainText('While many wild animal species struggle to survive');

    await page.getByRole('button', { name: 'Continue' }).click();

    // Q2: Short Answer -> Test typing words containing w/a/s/d and space inside .dom-overlay-interactive
    await expect(page.getByText('Trial 2 / 3')).toBeVisible();
    const shortInput = page.getByPlaceholder('Type short answer...');
    await shortInput.click();
    await page.keyboard.type('green corridors');
    await expect(shortInput).toHaveValue('green corridors');

    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.locator('aside mark')).toContainText('green corridors');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Q3: Gap Fill -> nighttime
    await expect(page.getByText('Trial 3 / 3')).toBeVisible();
    const gapInput = page.getByPlaceholder('Type missing word(s)...');
    await gapInput.click();
    await page.keyboard.type('nighttime');
    await expect(gapInput).toHaveValue('nighttime');
    await page.getByRole('button', { name: 'Cast' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // OutcomeModal reached
    await expect(page.getByText('Quest Cleared!')).toBeVisible();
    await expect(page.getByText('Score 3/3')).toBeVisible();
  });

  test('plays Band 6.5 Reading Adept Sanctuary covering TFNG, MCQ, Match Heading, and Match Info in Practice mode', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Practice (∞)' }).click();
    await page.getByRole('button', { name: 'reading', exact: true }).click();
    await expect(page.getByText('Cognitive Fatigue and Economic Decision-Making')).toBeVisible();

    const adeptCard = page
      .locator('div.grid > div', { hasText: 'Cognitive Fatigue and Economic Decision-Making' })
      .getByRole('button', { name: 'Enter Arena' });
    await adeptCard.click();

    // Q1: TFNG
    await expect(page.getByText('Trial 1 / 4')).toBeVisible();
    await page.getByRole('button', { name: 'FALSE', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Q2: MCQ
    await expect(page.getByText('Trial 2 / 4')).toBeVisible();
    await page.getByRole('button', { name: 'B. Viewing nature documentaries' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Q3: Match Heading
    await expect(page.getByText('Trial 3 / 4')).toBeVisible();
    await page.getByRole('button', { name: 'i. Experimental design and group tasks' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Q4: Match Info
    await expect(page.getByText('Trial 4 / 4')).toBeVisible();
    await page.getByRole('button', { name: 'Paragraph A', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByText('Quest Cleared!')).toBeVisible();
    await expect(page.getByText('Score 4/4')).toBeVisible();
  });

  test('forges a custom Reading quest via CustomForgeModal and returns keyboard focus cleanly', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Custom Quest Forge' }).click();
    await expect(page.getByText(/Custom Quest Forge \(/i)).toBeVisible();

    const titleInput = page.locator('input[type="text"]').first();
    await titleInput.fill('Solar Microgrids Study');

    const passageBox = page.getByPlaceholder(/Paste any open-access scientific article/i);
    await passageBox.click();
    await page.keyboard.type(
      'Solar microgrids distribute clean electricity across rural villages reliably. Engineers optimize battery storage for nighttime demand.'
    );
    await expect(passageBox).toHaveValue(
      'Solar microgrids distribute clean electricity across rural villages reliably. Engineers optimize battery storage for nighttime demand.'
    );

    await page.getByRole('button', { name: 'Forge Level & Enter Arena' }).click();

    await expect(page.getByText('Trial 1 / 2')).toBeVisible();
    await page.getByRole('button', { name: 'TRUE', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Blur focus outside inputs so WASD can move player without errors
    await page.locator('main canvas').click({ position: { x: 200, y: 200 }, force: true });
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(80);
    await page.keyboard.up('KeyD');

    await expect(page.getByText('Trial 2 / 2')).toBeVisible();
  });

  test('plays Writing Task 2 Arena with live word counter, AI rubric grading, and Outcome summary', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'writing', exact: true }).click();
    await expect(page.getByText('Automation and Future Employment')).toBeVisible();
    await page.getByRole('button', { name: 'Enter Arena' }).first().click();

    const essayBox = page.getByPlaceholder(/Type your essay response here/i);
    await essayBox.click();
    await page.keyboard.type(
      'Artificial intelligence and robotics are reshaping modern industries rapidly. Although certain manual roles disappear, societies also cultivate software engineering and clean energy sectors.'
    );

    await expect(page.getByTestId('writing-word-counter')).toContainText('23 / 250 Words');

    await page.getByRole('button', { name: /Strike Boss \(Submit Essay\)/i }).click();

    await expect(page.getByText(/Examiner AI Assessment/i)).toBeVisible();
    await expect(page.getByText('Task Response')).toBeVisible();
    await page.getByRole('button', { name: 'Complete Quest' }).click();

    await expect(page.getByText(/Writing Task 2 Rubric Summary/i)).toBeVisible();
  });

  test('plays Speaking Oral Chamber with Part switcher and displays v1 pronunciation invariant', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'speaking', exact: true }).click();
    await expect(page.getByText('Local Environmental Conservation Initiatives')).toBeVisible();
    await page.getByRole('button', { name: 'Enter Arena' }).first().click();

    await page.getByRole('button', { name: 'Part 2 (Cue)' }).click();
    const input = page.getByPlaceholder(/Speak with microphone or type your response here/i);
    await input.click();
    await page.keyboard.type(
      'Residents organized a neighborhood park cleanup and solar lighting project that transformed community spaces.'
    );

    await page.getByRole('button', { name: 'Send Turn' }).click();
    await expect(page.getByText(/Pronunciation: Not Evaluated \(v1\)/i)).toBeVisible();

    await page.getByRole('button', { name: 'Finish Trial' }).click();
    await expect(page.getByText(/Speaking Oral Assessment Summary/i)).toBeVisible();
  });

  test('renders ListeningAudioPlayer controls, speed switcher, and MapLabel interaction inside Listening quest', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'listening', exact: true }).click();
    await page.getByRole('button', { name: 'Enter Arena' }).first().click();

    await expect(page.getByText('Listening Broadcast:')).toBeVisible();
    const playButton = page.getByRole('button', { name: 'Play Audio Broadcast' });
    await expect(playButton).toBeVisible();
    await playButton.click();

    await expect(page.getByRole('button', { name: 'Pause Audio Broadcast' })).toBeVisible();
    await page.getByRole('button', { name: '1.25x' }).click();
    await expect(page.getByRole('slider', { name: 'Audio timeline scrubber' })).toBeVisible();

    // Verify MapLabel interaction works
    await expect(page.getByText('Hotspot Marker: NORTH_HALL')).toBeVisible();
    await page.getByRole('button', { name: 'Conservation Lab' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByRole('button', { name: 'TRUE', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Quest Cleared!')).toBeVisible();
  });
});
