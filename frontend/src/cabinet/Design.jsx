import React from 'react';
import Appearance from './Appearance';
import BrandTheme from './BrandTheme';
import AboutEdit from './AboutEdit';
import Settings from './Settings';

function Section({ title, children }) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
      {children}
    </section>
  );
}

/* Unified design workspace: device appearance, customer-facing brand, and business story. */
export default function Design({ ctx }) {
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Дизайн интерфейса</h1>
      <p className="text-sm text-slate-600">Настройте внешний вид кабинета и страницы онлайн-записи в одном месте.</p>
      <Section title="Название бизнеса">
        <Settings ctx={ctx} nameOnly />
      </Section>
      <Section title="Внешний вид кабинета">
        <Appearance ctx={ctx} embedded />
      </Section>
      <Section title="Внешний вид записи для клиентов">
        <BrandTheme ctx={ctx} embedded />
      </Section>
      <Section title="О нас">
        <AboutEdit ctx={ctx} embedded />
      </Section>
    </div>
  );
}
