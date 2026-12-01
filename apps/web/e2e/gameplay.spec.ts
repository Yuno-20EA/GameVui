import { expect, test, type Page } from '@playwright/test';

async function toViewportPoint(
  page: Page,
  logicalX: number,
  logicalY: number
): Promise<{ readonly x: number; readonly y: number }> {
  const box = await page.locator('main canvas').boundingBox();
  if (!box) {
    throw new Error('Phaser canvas boundingBox not available');
  }
  const scale = Math.min(box.width / 1280, box.height / 720);
  const offsetX = (box.width - 1280 * scale) / 2;
  const offsetY = (box.height - 720 * scale) / 2;
  return {
    x: box.x + offsetX + logicalX * scale,
    y: box.y + offsetY + logicalY * scale,
  };
}

async function waitForPhaserFrame(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      })
  );
}

async function clickLogicalCanvas(page: Page, lx: number, ly: number): Promise<void> {
  await waitForPhaserFrame(page);
  const pt = await toViewportPoint(page, lx, ly);
  await page.mouse.click(pt.x, pt.y);
}

async function dragLogicalCanvas(
  page: Page,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): Promise<void> {
  await waitForPhaserFrame(page);
  const start = await toViewportPoint(page, fromX, fromY);
  const end = await toViewportPoint(page, toX, toY);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 14 });
  await page.mouse.up();
}

test.describe('IELTS Quest End-to-End Gameplay (Fixture Mode)', () => {
  test('solves Shinkansen 4-stage Iron-Man style Canvas workshop before unlocking IELTS Reading Exam', async ({
    page,
  }) => {
    await page.goto('/');

    const canvas = page.locator('main canvas');
    await expect(canvas).toBeVisible();

    await page.getByRole('button', { name: 'reading', exact: true }).click();
    const shinkansenCard = page
      .locator('div.grid > div', { hasText: "Japan's Shinkansen & Maglev Engineering" })
      .getByRole('button', { name: 'Enter Arena' });
    await shinkansenCard.click();

    await expect(page.getByTestId('reading-situation-hud')).toBeVisible();
    await expect(page.getByTestId('unlock-reading-exam-btn')).toHaveCount(0);

    // Cycle [EN·VI] subtitle toggle
    await page.getByTestId('subtitle-mode-btn').click();
    await expect(page.getByTestId('subtitle-vi')).toHaveCount(0);
    await page.getByTestId('subtitle-mode-btn').click();
    await expect(page.getByTestId('subtitle-en')).toHaveCount(0);
    await page.getByTestId('subtitle-mode-btn').click();
    await expect(page.getByTestId('subtitle-en')).toBeVisible();
    await expect(page.getByTestId('subtitle-vi')).toBeVisible();

    await expect(page.getByTestId('reading-situation-hud')).toHaveAttribute('data-scene-ready', 'true');
    await page.getByTestId('begin-situation-btn').click();

    // Stage 1: FSW Friction Stir Welding seam drag_trace
    await dragLogicalCanvas(page, 430, 318, 850, 318);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 2: 15m Kingfisher Nose drag_snap
    await dragLogicalCanvas(page, 300, 458, 742, 312);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 3: -269°C Cryo & 150+ km/h Maglev dial_calibrate
    await dragLogicalCanvas(page, 496, 478, 760, 478);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 4: 3-Phase LSM Breakers toggle_switch
    await clickLogicalCanvas(page, 430, 455);
    await clickLogicalCanvas(page, 640, 455);
    await clickLogicalCanvas(page, 850, 455);

    // Exam CTA unlocks only after all 4 situations clear
    await expect(page.getByTestId('unlock-reading-exam-btn')).toBeVisible();
    await page.getByTestId('unlock-reading-exam-btn').click();
    await expect(page.getByText('Trial 1 / 10')).toBeVisible();
  });

  test('mounts Phaser canvas, solves Urban Birds Canvas situations, unlocks Reading arena with WASD/Space typing, highlights evidence, and reaches OutcomeModal', async ({
    page,
  }) => {
    await page.goto('/');

    const canvas = page.locator('main canvas');
    await expect(canvas).toBeVisible();

    await page.getByRole('button', { name: 'reading', exact: true }).click();
    await expect(page.getByText('How Birds Survive and Adapt in Modern Cities').first()).toBeVisible();
    await page
      .locator('div.grid > div', { hasText: 'How Birds Survive and Adapt in Modern Cities' })
      .first()
      .getByRole('button', { name: 'Enter Arena' })
      .click();

    await expect(page.getByTestId('reading-situation-hud')).toHaveAttribute('data-scene-ready', 'true');
    await page.getByTestId('begin-situation-btn').click();

    // Stage 1: Songbird pitch dial_calibrate (1.8 kHz -> 4.25 kHz)
    await dragLogicalCanvas(page, 485, 478, 747, 478);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 2: Day rush OFF & Night chorus ON toggle_switch
    await clickLogicalCanvas(page, 500, 455);
    await clickLogicalCanvas(page, 780, 455);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 3: Green Corridor + Urban Nest Fibers drag_snap
    await dragLogicalCanvas(page, 290, 458, 640, 300);
    await page.waitForTimeout(220);
    await dragLogicalCanvas(page, 990, 458, 880, 235);

    await expect(page.getByTestId('unlock-reading-exam-btn')).toBeVisible();
    await page.getByTestId('unlock-reading-exam-btn').click();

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
    await expect(page.getByText('Cognitive Fatigue and Economic Decision-Making').first()).toBeVisible();

    const adeptCard = page
      .locator('div.grid > div', { hasText: 'Cognitive Fatigue and Economic Decision-Making' })
      .first()
      .getByRole('button', { name: 'Enter Arena' });
    await adeptCard.click();

    await expect(page.getByTestId('reading-situation-hud')).toHaveAttribute('data-scene-ready', 'true');
    await page.getByTestId('begin-situation-btn').click();
    // Stage 1: drag_snap cohorts
    await dragLogicalCanvas(page, 300, 458, 470, 280);
    await page.waitForTimeout(220);
    await dragLogicalCanvas(page, 980, 458, 810, 280);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 2: dial_calibrate cognitive exertion (30% -> 85%)
    await dragLogicalCanvas(page, 507, 478, 800, 478);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 3: toggle_switch rest protocol
    await clickLogicalCanvas(page, 500, 455);
    await clickLogicalCanvas(page, 780, 455);
    await expect(page.getByTestId('unlock-reading-exam-btn')).toBeVisible();
    await page.getByTestId('unlock-reading-exam-btn').click();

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

  test('forges a custom Reading quest via CustomForgeModal, solves Solar Microgrid Canvas stages, and returns keyboard focus cleanly', async ({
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

    await expect(page.getByTestId('reading-situation-hud')).toHaveAttribute('data-scene-ready', 'true');
    await page.getByTestId('begin-situation-btn').click();
    // Stage 1: island mode toggle_switch
    await clickLogicalCanvas(page, 500, 455);
    await clickLogicalCanvas(page, 780, 455);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 2: PV -> Smart Inverter -> LFP Battery wire_connect (tests chained shared junction node)
    await dragLogicalCanvas(page, 340, 285, 640, 285);
    await dragLogicalCanvas(page, 640, 285, 940, 285);
    await expect(page.getByTestId('next-situation-btn')).toBeVisible();
    await page.getByTestId('next-situation-btn').click();

    // Stage 3: 20 ms night backup dial_calibrate
    await dragLogicalCanvas(page, 754, 478, 445, 478);
    await expect(page.getByTestId('unlock-reading-exam-btn')).toBeVisible();
    await page.getByTestId('unlock-reading-exam-btn').click();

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

    await page.getByRole('button', { name: /Viết Bài Ngay/i }).click();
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

    await page.getByRole('button', { name: 'Strike Turn' }).click();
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

    await expect(page.getByText('Cinematic Stage Audio')).toBeVisible();
    const playButton = page.getByRole('button', { name: 'Play Audio Broadcast' });
    await expect(playButton).toBeVisible();
    await playButton.click();

    await expect(page.getByRole('button', { name: 'Pause Audio Broadcast' })).toBeVisible();
    await page.getByRole('button', { name: '1.25x' }).click();
    await expect(page.getByRole('slider', { name: 'Audio timeline scrubber' })).toBeVisible();

    // Verify MapLabel interaction works
    await expect(page.getByText('Hotspot Marker: NORTH_HALL')).toBeVisible();
    await page.getByRole('button', { name: 'Conservation Lab', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByRole('button', { name: 'TRUE', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Quest Cleared!')).toBeVisible();
  });
});
