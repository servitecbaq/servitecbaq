#!/usr/bin/env node
/* Contenido de /us/ — la oferta remota de Servitecbaq para clientes en Estados
   Unidos. Unica fuente de verdad de esa pagina: el HTML sale de
   scripts/build-pages.js (`usPage`), no se edita a mano.

   Toda afirmacion de esta pagina tiene que sostenerse en lo que el sitio ya
   publica de los servicios locales (services.json: Microsoft 365 y Azure,
   Active Directory y GPO, respaldos empresariales, monitoreo, PowerShell) o en
   el repositorio de productos. Lo que no se puede entregar desde Barranquilla
   sin estar presente se declara en `fuera`, no se omite.

   Modelo de comunicacion: escrito y asincronico (WhatsApp y correo). No hay
   llamadas entrantes ni salientes ni reuniones agendadas; eso es parte del
   servicio, no una disculpa, y por eso aparece como `comunicacion` y como
   limitacion en `fuera`. */

module.exports = {
  slug: 'us',
  lang: 'en',

  kicker: 'Remote services · United States',
  title: 'Microsoft 365 & User Administration in the U.S. | Servitecbaq',
  h1: 'Remote IT and Microsoft 365 administration for U.S. teams',
  meta: 'User and license administration, email backup and endpoint monitoring for U.S. businesses. Delivered remotely, entirely in writing, no calls. Servitecbaq.',

  /* Vista previa en ingles: og-marca.jpg dice «Soporte técnico a domicilio» y
     «Barranquilla», asi que compartir /us/ en LinkedIn o correo salia en espanol.
     Se renderiza con og-us/render.cjs (fuera del repo) a 1200x630. */
  ogImage: '/img/og-us.jpg',

  intro: [
    'Servitecbaq is an IT firm based in Barranquilla, Colombia. We administer the parts of a Microsoft 365 tenant that a small team never has time for: the accounts, the licenses, the groups, the backups and the endpoints — as a remote service for businesses in the United States.',
    'Everything runs in writing. You open a request by WhatsApp or email, we work inside your tenant under a role you granted and can revoke, and every change comes back as a written record. No calls, no meetings to schedule, no waiting for a technician to dial in.'
  ],

  cta: {
    waText: 'Hi Servitecbaq, I am in the United States and I need help administering Microsoft 365 users and licenses.',
    waLabel: 'Chat on WhatsApp',
    mailSubject: 'Remote IT administration (United States)',
    mailLabel: 'Email soporte@servitecbaq.com'
  },

  /* Datos duros del servicio, sin promesas. */
  facts: [
    ['Where', 'Remote only · all U.S. time zones'],
    ['Hours', 'Mon–Sat, 9:00 a.m.–5:00 p.m. Colombia time (UTC−5)'],
    ['Channel', 'WhatsApp and email, in writing'],
    ['Languages', 'English (written) and Spanish'],
    ['Contracting', 'Servitecbaq, Colombia · invoice in USD'],
    ['Billing', 'Monthly per scope · quoted before any work']
  ],

  servicios: [
    {
      icon: 'h-identification',
      t: 'User and identity administration',
      d: 'The Microsoft 365 and Entra ID lane that never gets cleaned up: who has an account, what they may open, and what happens when they leave.',
      items: [
        'Onboarding and offboarding with a written checklist per person',
        'Licenses, mailboxes, groups and role assignments',
        'Conditional access, MFA re-enrollment and legacy authentication cleanup',
        'Shared mailboxes, distribution lists and resource booking',
        'Password resets and self-service recovery for staff who lost access',
        'Tenant review: unused licenses, orphaned mailboxes, stale guest accounts'
      ]
    },
    {
      icon: 'h-chat-bubble-left-right',
      t: 'Asynchronous remote support',
      d: 'A queue, not a phone line. Each request becomes a written ticket with a status, and the answer arrives inside business hours.',
      items: [
        'Intake by WhatsApp or email — you describe it, we do not need a call to understand it',
        'One written thread per request, with what was changed and when',
        'Named technician for the account, not a rotating pool',
        'Screenshots, commands and configuration files as the evidence of the work',
        'Monthly summary of everything touched, so nothing is a mystery',
        'Recurring fixes written up so the same question is not asked twice'
      ]
    },
    {
      icon: 'h-archive-box',
      t: 'Email and file backup',
      d: 'Microsoft keeps a recycle bin, not a backup. We keep copies you can bring back, and we prove they restore.',
      items: [
        'Exchange Online mailboxes, OneDrive and SharePoint protected on a schedule',
        'Retention policy agreed per data type, not a default nobody reads',
        'Restore tests run on a calendar and reported in writing',
        'Single-mailbox restore for legal requests, ex-employees or an audit',
        'Export before offboarding, so a departing user does not take history with them',
        'Recovery plan: what gets restored first, by whom, and in what order'
      ]
    },
    {
      icon: 'h-shield-check',
      t: 'Endpoints and monitoring',
      d: 'Laptops, servers and licenses watched centrally, so an issue is a written alert instead of a complaint from a user.',
      items: [
        'Central antivirus / EDR console across the fleet',
        'Patch and update cycles with a report of what was applied and what failed',
        'Device inventory with owner, serial number, warranty and age',
        'Disk, health and connectivity alerts on servers and workstations',
        'Standard build template for a new laptop, so the fifth one matches the first',
        'Monthly status report: inventory, alerts, open items and licenses'
      ]
    }
  ],

  serviciosIntro: 'Four lanes, taken separately or together. Most U.S. clients start with the accounts and the backup, then add monitoring once the tenant is clean.',

  /* Barranquilla es UTC−5 todo el año: la comparacion es exacta, no aproximada. */
  zona: {
    title: 'Your business morning is our business day',
    intro: 'Barranquilla does not change clocks: it sits on UTC−5 all year, which is Eastern Standard Time in winter and one hour ahead of Central in summer. Our 9:00–17:00 window overlaps your working hours in every U.S. zone.',
    filas: [
      ['Eastern (ET)', '9:00 a.m. – 5:00 p.m. your time', 'Same clock in winter; we are one hour ahead from March to November.'],
      ['Central (CT)', '8:00 a.m. – 4:00 p.m. your time', 'We finish an hour after you start; the full day is covered.'],
      ['Mountain (MT)', '7:00 a.m. – 3:00 p.m. your time', 'Morning requests are answered the same day.'],
      ['Pacific (PT)', '6:00 a.m. – 2:00 p.m. your time', 'Your late afternoon becomes our next morning, inside business hours.']
    ],
    nota: 'A request that arrives after 5:00 p.m. Colombia time is answered at 9:00 a.m. the next business day, in writing. Monitoring alerts are the exception: those are collected overnight and reported with the rest.'
  },

  /* El modelo de trabajo, dicho antes de que alguien espere un teléfono. */
  comunicacion: {
    title: 'How we work: everything in writing',
    intro: 'This is deliberate. Written requests leave a record of what was asked and what was changed, they can be reviewed by someone else on your team, and nobody has to be on a call to fix an account.',
    filas: [
      ['h-chat-bubble-left-right', 'You write', 'WhatsApp or email, in English. A screenshot or a user name is usually enough to start.'],
      ['h-clipboard', 'We confirm the scope', 'Before touching anything: what we will change, what we need access to, and what stays with you.'],
      ['h-key', 'We work inside your tenant', 'Under a delegated Entra ID role you granted, with MFA on our account. Every action lands in your own audit log.'],
      ['h-document-text', 'You get the record', 'What changed, when, and how to reverse it. Approvals and follow-ups stay in the same thread.']
    ]
  },

  pasos: [
    { t: 'You send the numbers', d: 'How many users and mailboxes, which licenses you pay for, how many endpoints, and what is hurting today. Chat or email, no call needed.' },
    { t: 'We return a written scope', d: 'One page: what we administer, what we do not, what we need in terms of access, and the monthly cost in USD. Nothing is billed before you approve it.' },
    { t: 'You delegate a scoped role', d: 'A Entra ID role limited to what we administer, with MFA on our account. You keep the ability to revoke it at any moment, and the first pass documents the tenant before changing it.' },
    { t: 'Steady state', d: 'The request queue runs, changes come back written, the monthly report arrives, and a restore test is scheduled each quarter.' }
  ],

  /* Lo que un cliente de EE. UU. necesita saber antes de contratar, dicho en la
     pagina y no despues del primer correo. */
  fuera: {
    title: 'What this service is not',
    filas: [
      'No on-site work in the United States. Everything we do is remote: a screen that has to be replaced or a switch that needs cabling belongs to a local technician, and we write the instructions they follow.',
      'No voice. There are no inbound or outbound calls and no scheduled meetings, so every request, approval and change has to come as a message or an email.',
      'No license reselling. Microsoft 365 subscriptions stay with your existing partner or with Microsoft; we administer them and tell you which ones you are paying for and nobody uses.',
      'No 24/7 desk. Responses live inside Monday–Saturday business hours in Colombia time. Outside them, monitoring collects the alerts and the queue opens the next morning.',
      'No U.S. legal entity. Contracting is with Servitecbaq in Colombia, invoiced in USD: no W-9 and no U.S. EIN, which matters if your accounting requires one.'
    ]
  },

  faq: [
    { q: 'Do you work in U.S. time zones?', a: 'Yes, and the overlap is real. Barranquilla is UTC−5 the whole year, the same as Eastern in winter. Our business hours cover your working hours in every zone, and a request left late is answered at the start of our next business day.' },
    { q: 'What access do you need to start?', a: 'A delegated role in Microsoft Entra ID, scoped to what we administer, with MFA enabled on our account. We do not need your global admin credentials, and nothing is changed in the tenant before the written scope is approved. You can revoke the role at any time.' },
    { q: 'How do we get started?', a: 'Send the number of users and mailboxes, the licenses you pay for and what is breaking now. We answer the same business day with a one-page scope and the monthly cost in USD.' },
    { q: 'Do you replace our current IT provider?', a: 'Not necessarily. Many clients keep a local provider for the physical desk and hand us the identity, mail and backup lane, because that part is not tied to a location. We work inside the scope you assign us, even if another party does the rest.' },
    { q: 'Is our data safe with a team outside the United States?', a: 'The work happens inside your own tenant with your own accounts, so every action is recorded in your audit log and the data never leaves your environment. We do not hold copies of your mail or files outside it, and the delegated access is reversible from your side.' },
    { q: 'What does it cost?', a: 'The scope sets the price: a monthly fee per administration lane, quoted in USD once we know how many users, licenses and endpoints are involved. There is no published flat rate, because a five-seat tenant and a sixty-seat tenant do not need the same work.' },
    { q: 'Can your team handle Spanish-speaking staff?', a: 'Both languages. Documentation and tickets go in English by default; if part of your team works in Spanish, the same thread answers in Spanish.' }
  ],

  /* La pagina abre en ingles, pero el resto del sitio sigue en espanol y esta
     abierto: el visitante de EE. UU. puede recorrerlo. */
  explorar: {
    title: 'The same team, in Spanish',
    intro: 'Everything else on this site is written for our local market in Barranquilla: the on-site services, the products we build and the guides. It stays open to you.',
    links: [
      ['Soluciones · KioskCast digital signage', '/soluciones/kioskcast/'],
      ['Soluciones · what we develop', '/soluciones/'],
      ['Servicios · on-site IT in Barranquilla', '/#servicios'],
      ['Apps · our own software', '/#apps'],
      ['Tips · guides in Spanish', '/tips/'],
      ['Marca · brand kit', '/marca/']
    ]
  },

  /* Muro para quien llega desde fuera de EE. UU. por un enlace directo. */
  muro: {
    badge: 'United States clients only',
    t: 'This page is the U.S. offer',
    d: 'It opens automatically for visitors connecting from the United States, because it describes the remote administration work we take on there. If you are reading this from another country, the site for you is the Spanish one: on-site service in Barranquilla, Soledad and Puerto Colombia, plus the products we develop.',
    a1: 'Go to the Spanish site',
    a1Href: '/',
    a2: 'Email us instead',
    nota: 'A U.S. client visiting from abroad can also reach us by email: if your connection shows another country, this page stays closed and we send you the offer in writing.'
  },

  nav: [
    ['Services', '#servicios'],
    ['How we work', '#comunicacion'],
    ['Time zones', '#zona'],
    ['Steps', '#pasos'],
    ['Limits', '#fuera'],
    ['FAQ', '#faq'],
    ['Spanish site', '/']
  ],

  ctaFinal: {
    title: 'Tell us what is breaking',
    text: 'Send the number of users and the licenses you pay for. You get a written scope and a monthly price in USD, the same business day.',
    waText: 'Hi Servitecbaq, I would like a quote for remote Microsoft 365 administration for my U.S. team.'
  },

  ficha: [
    ['Company', 'Servitecbaq · Barranquilla, Colombia'],
    ['Serving', 'United States, remote only'],
    ['Operating since', '2015, in Barranquilla'],
    ['Stack administered', 'Microsoft 365, Entra ID, Azure, Windows and Linux servers, VMware'],
    ['Automation', 'PowerShell for recurring tenant and endpoint tasks'],
    ['Products built', 'KioskCast digital signage, App Saldo, an in-house billing module'],
    ['License model', 'Monthly, per written scope · no long-term lock-in'],
    ['Contact', 'WhatsApp and email, Monday–Saturday business hours (UTC−5)']
  ]
};
