import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Info, Lock, ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const AboutPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const BackIcon = i18n.dir() === 'ltr' ? ArrowLeft : ArrowRight;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Info className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
            <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white">
              {t('legal.aboutTitle')}
            </h1>
          </div>
          <Link
            to="/"
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{t('legal.backHome')}</span>
          </Link>
        </div>

        <div className="space-y-4 text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p>{t('legal.aboutIntro')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
              <h2 className="font-bold text-slate-900 dark:text-white text-xs md:text-sm">
                {t('legal.aboutCard1Title')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t('legal.aboutCard1Desc')}
              </p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
              <h2 className="font-bold text-slate-900 dark:text-white text-xs md:text-sm">
                {t('legal.aboutCard2Title')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t('legal.aboutCard2Desc')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AcceptableUsePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const BackIcon = i18n.dir() === 'ltr' ? ArrowLeft : ArrowRight;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white">
              {t('legal.acceptableUseTitle')}
            </h1>
          </div>
          <Link
            to="/"
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{t('legal.backHome')}</span>
          </Link>
        </div>

        <div className="space-y-3 text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-amber-700 dark:text-amber-300">
            {t('legal.acceptableUseLead')}
          </p>
          <ul className="list-disc ps-5 space-y-2 text-xs md:text-sm">
            <li>{t('legal.acceptableUseItem1')}</li>
            <li>{t('legal.acceptableUseItem2')}</li>
            <li>{t('legal.acceptableUseItem3')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const BackIcon = i18n.dir() === 'ltr' ? ArrowLeft : ArrowRight;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />
            <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white">
              {t('legal.privacyTitle')}
            </h1>
          </div>
          <Link
            to="/"
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{t('legal.backHome')}</span>
          </Link>
        </div>

        <div className="space-y-4 text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <h2 className="font-bold text-slate-900 dark:text-white">{t('legal.privacyDefaultLocalTitle')}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t('legal.privacyDefaultLocalDesc')}</p>
          </div>

          <div className="p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-800/60 rounded-lg space-y-1.5">
            <h2 className="font-bold text-amber-900 dark:text-amber-300">{t('legal.privacyCloudStorageTitle')}</h2>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80">{t('legal.privacyCloudStorageDesc')}</p>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80 pt-1">{t('firebase.cloudPrivacyNote')}</p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <h2 className="font-bold text-slate-900 dark:text-white">{t('legal.privacyUploadedVsNotTitle')}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t('legal.privacyUploadedDesc')}</p>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 pt-1">
              {t('legal.privacyNeverUploadedDesc')}
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <h2 className="font-bold text-slate-900 dark:text-white">{t('legal.privacyOpenRouterTitle')}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t('legal.privacyOpenRouterDesc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
              <h2 className="font-bold text-slate-900 dark:text-white">{t('legal.privacyRetentionTitle')}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{t('legal.privacyRetentionDesc')}</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
              <h2 className="font-bold text-slate-900 dark:text-white">{t('legal.privacyExportDeleteTitle')}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{t('legal.privacyExportDeleteDesc')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
