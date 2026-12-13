import { test, expect } from '@playwright/test';
import fs from 'fs';

test.describe('Cyber0information Core User Journey', () => {
  test('open entry, edit notes, export JSON, import JSON preview, and restore defaults preserving custom', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. Verify initial entries render and open the first entry via click
    const firstCard = page
      .locator('button[aria-label*="التفاصيل"], button[aria-label*="Details"]')
      .first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    // Verify route navigated to /entry/:id and modal dialog opened
    await expect(page).toHaveURL(/\/entry\//);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // 2. Edit personal notes and save
    const editNotesBtn = dialog.getByRole('button', { name: /تعديل الملاحظات|Edit Notes/ });
    await editNotesBtn.click();
    const notesTextarea = dialog.locator('textarea').first();
    await notesTextarea.fill('E2E_VERIFIED_NOTE_12345');
    await dialog.getByRole('button', { name: /حفظ الملاحظة|Save Note/ }).click();

    await expect(dialog.getByText('E2E_VERIFIED_NOTE_12345')).toBeVisible();

    // Close entry modal
    await dialog.getByRole('button', { name: /إغلاق|Close/ }).first().click();
    await expect(page).toHaveURL('/');

    // 3. Open Settings modal, export JSON backup, and prepare import payload with a custom entry
    const settingsBtn = page.getByRole('button', { name: /إعدادات|Settings|OpenRouter/ }).first();
    await settingsBtn.click();

    const settingsDialog = page.getByRole('dialog');
    await expect(settingsDialog).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      settingsDialog.getByRole('button', { name: /JSON/ }).click(),
    ]);
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    const exportedContent = fs.readFileSync(downloadPath!, 'utf-8');
    const parsedExport = JSON.parse(exportedContent);
    expect(parsedExport.schemaVersion).toBe(3);
    expect(Array.isArray(parsedExport.entries)).toBe(true);

    // 4. Import JSON containing 1 brand-new custom entry via preview modal
    const customImportPayload = {
      schemaVersion: 3,
      entries: [
        {
          id: 'e2e-imported-custom-1',
          title: 'سجل مستورد لاختبار E2E',
          titleEn: 'E2E Imported Custom Entry',
          category: 'web',
          phase: 'Initial Access',
          tool: 'FFUF',
          difficulty: 'Beginner',
          targetOS: 'Web',
          description: 'Imported during Playwright E2E test',
          commands: [
            {
              id: 'cmd-e2e-1',
              command: 'ffuf -u http://10.10.11.24/FUZZ -w /usr/share/wordlists/rockyou.txt',
              description: 'Fuzz directories',
            },
          ],
          tags: ['e2e', 'ffuf'],
          createdAt: '2026-03-01T00:00:00.000Z',
          updatedAt: '2026-03-01T00:00:00.000Z',
          isCustom: true,
          verified: true,
        },
      ],
    };

    const fileInput = settingsDialog.getByTestId('import-json-input');
    await fileInput.setInputFiles({
      name: 'e2e-import.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(customImportPayload)),
    });

    // ImportPreviewModal should appear showing 1 new record
    const confirmImportBtn = page.getByRole('button', { name: /تأكيد الاستيراد|Confirm Import/ });
    await expect(confirmImportBtn).toBeVisible();
    await confirmImportBtn.click();

    // Verify imported custom entry appears in UI
    await expect(page.getByText('سجل مستورد لاختبار E2E')).toBeVisible();

    // 5. Reopen Settings -> Restore defaults preserving custom entries
    await settingsBtn.click();
    const restoreBtn = page.getByRole('button', {
      name: /استعادة البيانات الافتراضية|Restore Defaults/,
    });
    await restoreBtn.click();

    const confirmResetBtn = page.getByRole('button', {
      name: /استعادة مع حفظ ملاحظاتي|Restore \(Keep Custom\)/,
    });
    await expect(confirmResetBtn).toBeVisible();
    await confirmResetBtn.click();

    // Custom entry must still be preserved!
    await expect(page.getByText('سجل مستورد لاختبار E2E')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
