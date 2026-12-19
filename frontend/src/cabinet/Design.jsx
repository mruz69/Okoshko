import React from 'react';
import Appearance from './Appearance';
import BrandTheme from './BrandTheme';
import AboutEdit from './AboutEdit';
import Settings from './Settings';

function Section({ title, children, eyebrow }) {
  return (
    <section className="slotly-owner-card space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="space-y-1">
        {eyebrow && <div className="slotly-owner-eyebrow">{eyebrow}</div>}
        <h2 className="slotly-owner-card-title">{title}</h2>
      </div>
      {children}
    </section>
  );
}

/* Unified design workspace: device appearance, customer-facing brand, and business story. */
export default function Design({ ctx }) {
  return (
    <div className="slotly-owner slotly-owner-design space-y-4">
      <header className="slotly-owner-page-head">
        <div className="slotly-owner-eyebrow">ВАШ БРЕНД · ВАШЕ ПРОСТРАНСТВО</div>
        <h1 className="slotly-owner-heading">Дизайн интерфейса</h1>
        <p className="slotly-owner-lead">Настройте внешний вид кабинета и страницы онлайн-записи в единой визуальной системе Slotly.</p>
      </header>
      <Section eyebrow="01 · БИЗНЕС" title="Название бизнеса">
        <Settings ctx={ctx} nameOnly />
      </Section>
      <Section eyebrow="02 · КАБИНЕТ" title="Внешний вид кабинета">
        <Appearance ctx={ctx} embedded />
      </Section>
      <Section eyebrow="03 · КЛИЕНТСКИЙ ОПЫТ" title="Внешний вид записи для клиентов">
        <BrandTheme ctx={ctx} embedded />
      </Section>
      <Section eyebrow="04 · ИСТОРИЯ" title="О нас">
        <AboutEdit ctx={ctx} embedded />
      </Section>
    </div>
  );
}
