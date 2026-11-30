import { Button, Container, Group, SimpleGrid, Text, ThemeIcon, Title } from '@mantine/core';
import { Link } from 'react-router';

import type { Role } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { ROLE_COLOR } from '../../auth/roles';
import {
  IconArrowRight,
  IconBuildingWarehouse,
  IconChartHistogram,
  IconCheck,
  IconDeviceMobile,
  IconForklift,
  IconHistory,
  IconLogin2,
  IconPackage,
  IconShieldLock,
  IconTruckLoading,
  IconTruckReturn,
  type Icon,
} from '../../components/icons';
import { Logo } from '../../components/Logo';
import { RoleBadge } from '../../components/RoleBadge';
import classes from './HomePage.module.css';
import { LiveFloorPreview } from './LiveFloorPreview';
import { Reveal } from './Reveal';

const STATS = [
  { value: '25', label: 'floor locations', hint: '24 storage + A1 transfer' },
  { value: '< 5 s', label: 'cross-session sync', hint: 'every open screen stays current' },
  { value: '3', label: 'roles', hint: 'admin · auditor · technician' },
  { value: '7 days', label: 'occupancy history', hint: 'derived from every movement' },
];

const FEATURES: { icon: Icon; color: string; title: string; text: string }[] = [
  {
    icon: IconBuildingWarehouse,
    color: 'brand',
    title: 'Live floor map',
    text: 'Green for free, red for occupied, amber for the A1 transfer point — always with labels and icons, never colour alone.',
  },
  {
    icon: IconTruckLoading,
    color: 'red',
    title: 'Safe load & unload',
    text: 'Validated dialogs, a nearest-to-A1 suggestion, and conflict checks so two people can never fill the same location.',
  },
  {
    icon: IconChartHistogram,
    color: 'cyan',
    title: 'Audit dashboard',
    text: 'Current occupancy, a seven-day history chart and a searchable inventory with dwell times for every pallet.',
  },
  {
    icon: IconHistory,
    color: 'orange',
    title: 'Movement ledger',
    text: 'Every load and unload records who did it and when. The history chart is calculated from the same records.',
  },
  {
    icon: IconShieldLock,
    color: 'grape',
    title: 'Role-based access',
    text: 'Each role sees exactly what it may do, and the API enforces it — hiding a button is never the only protection.',
  },
  {
    icon: IconDeviceMobile,
    color: 'green',
    title: 'Works on any screen',
    text: 'A bottom-sheet inspector on phones, keyboard navigation on desktop, and reduced-motion support throughout.',
  },
];

const STEPS: { icon: Icon; title: string; text: string }[] = [
  {
    icon: IconPackage,
    title: 'Palletise at A1',
    text: 'Enter the pallet number, barcode, product and quantity. Every pallet enters through the A1 transfer point.',
  },
  {
    icon: IconForklift,
    title: 'Shuttle stores it',
    text: 'The shuttle moves the pallet to the free location you chose, and the cell turns red on every open screen.',
  },
  {
    icon: IconTruckReturn,
    title: 'Unload returns it',
    text: 'Confirm an unload and the pallet goes back to A1 and leaves stock. The location is free again immediately.',
  },
];

const ROLES: { role: Role; summary: string; abilities: string[] }[] = [
  {
    role: 'TECHNICIAN',
    summary: 'Runs the floor',
    abilities: ['Load and unload pallets', 'Inspect any location', 'Check shuttle status'],
  },
  {
    role: 'AUDITOR',
    summary: 'Inspects, read-only',
    abilities: ['Occupancy dashboard', 'Seven-day history', 'Inventory and movement ledger'],
  },
  {
    role: 'ADMIN',
    summary: 'Everything, plus people',
    abilities: ['All technician and auditor tools', 'Create accounts and assign roles', 'Reset passwords, remove access'],
  },
];

/** Public landing page. Signed-in users get a shortcut back into the app instead of "Sign in". */
export function HomePage() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const primary = signedIn
    ? { to: '/floor', label: 'Open floor map', icon: IconArrowRight }
    : { to: '/login', label: 'Sign in', icon: IconLogin2 };

  return (
    <div className={classes.page}>
      <header className={classes.topbar}>
        <Container size="lg" className={classes.topbarInner}>
          <Link to="/" className={classes.brandLink} aria-label="Gridora home">
            <Logo inverted />
          </Link>
          <nav className={classes.topLinks} aria-label="Page sections">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#roles">Roles</a>
          </nav>
          <Button component={Link} to={primary.to} size="sm" rightSection={<primary.icon size={16} />}>
            {primary.label}
          </Button>
        </Container>
      </header>

      <main>
        {/* ---- Hero ---------------------------------------------------- */}
        <section className={classes.hero}>
          <Container size="lg" className={classes.heroGrid}>
            <div className={classes.heroCopy}>
              <span className={classes.eyebrow}>
                <span className={classes.liveDot} /> Live warehouse floor control
              </span>
              <Title order={1} className={classes.heroTitle}>
                Every pallet, every slot, <span className={classes.gradientText}>always in sync.</span>
              </Title>
              <Text className={classes.heroLead}>
                Gridora gives technicians, auditors and admins one live view of the warehouse floor — shuttle-backed
                load and unload, role-based access, and an audit trail for every movement.
              </Text>
              <Group gap="sm" mt="xl">
                <Button component={Link} to={primary.to} size="lg" rightSection={<primary.icon size={18} />}>
                  {primary.label}
                </Button>
                <Button component="a" href="#how-it-works" size="lg" variant="default" className={classes.ghostButton}>
                  See how it works
                </Button>
              </Group>
              {!signedIn && (
                <Text size="sm" className={classes.heroNote}>
                  Accounts are issued by your administrator — there is no public sign-up.
                </Text>
              )}
            </div>
            <div className={classes.heroVisual}>
              <LiveFloorPreview />
            </div>
          </Container>
        </section>

        {/* ---- Stats ---------------------------------------------------- */}
        <Container size="lg" className={classes.statsWrap}>
          <div className={classes.stats}>
            {STATS.map((stat) => (
              <div key={stat.label} className={classes.stat}>
                <span className={classes.statValue}>{stat.value}</span>
                <span className={classes.statLabel}>{stat.label}</span>
                <span className={classes.statHint}>{stat.hint}</span>
              </div>
            ))}
          </div>
        </Container>

        {/* ---- Features --------------------------------------------------- */}
        <section id="features" className={classes.section}>
          <Container size="lg">
            <Reveal>
              <SectionHeading eyebrow="Features" title="Built for the floor, not the spreadsheet">
                Everything a small automated warehouse needs to know where every pallet is — and who put it there.
              </SectionHeading>
            </Reveal>
            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg" mt={48}>
              {FEATURES.map((feature, index) => (
                <Reveal key={feature.title} delay={(index % 3) * 80}>
                  <article className={classes.featureCard}>
                    <ThemeIcon size={44} radius="md" variant="light" color={feature.color}>
                      <feature.icon size={24} stroke={1.7} />
                    </ThemeIcon>
                    <Title order={3} className={classes.cardTitle}>
                      {feature.title}
                    </Title>
                    <Text size="sm" c="dimmed">
                      {feature.text}
                    </Text>
                  </article>
                </Reveal>
              ))}
            </SimpleGrid>
          </Container>
        </section>

        {/* ---- How it works ---------------------------------------------- */}
        <section id="how-it-works" className={`${classes.section} ${classes.sectionWhite}`}>
          <Container size="lg">
            <Reveal>
              <SectionHeading eyebrow="How it works" title="From transfer point to storage and back">
                A1 is where pallets enter and leave. The shuttle does the moving; Gridora keeps everyone in sync.
              </SectionHeading>
            </Reveal>
            <ol className={classes.steps}>
              {STEPS.map((step, index) => (
                <li key={step.title} className={classes.step}>
                  <Reveal delay={index * 120}>
                    <div className={classes.stepBadge}>
                      <step.icon size={26} stroke={1.7} />
                      <span className={classes.stepNumber}>{index + 1}</span>
                    </div>
                    <Title order={3} className={classes.cardTitle}>
                      {step.title}
                    </Title>
                    <Text size="sm" c="dimmed">
                      {step.text}
                    </Text>
                  </Reveal>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* ---- Roles ------------------------------------------------------ */}
        <section id="roles" className={classes.section}>
          <Container size="lg">
            <Reveal>
              <SectionHeading eyebrow="Roles" title="The right tools for every person on the floor">
                Access is decided by role and enforced on the server for every request.
              </SectionHeading>
            </Reveal>
            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg" mt={48}>
              {ROLES.map((item, index) => (
                <Reveal key={item.role} delay={index * 80}>
                  <article
                    className={classes.roleCard}
                    style={{ borderTopColor: `var(--mantine-color-${ROLE_COLOR[item.role]}-5)` }}
                  >
                    <RoleBadge role={item.role} size="lg" />
                    <Text fw={600} mt="sm" mb="md">
                      {item.summary}
                    </Text>
                    <ul className={classes.checkList}>
                      {item.abilities.map((ability) => (
                        <li key={ability}>
                          <IconCheck size={16} className={classes.checkIcon} aria-hidden="true" />
                          {ability}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              ))}
            </SimpleGrid>
          </Container>
        </section>

        {/* ---- Call to action ------------------------------------------- */}
        <section className={classes.cta}>
          <Container size="md" ta="center">
            <Reveal>
              <Title order={2} className={classes.ctaTitle}>
                {signedIn ? 'Back to the floor?' : 'Ready to check the floor?'}
              </Title>
              <Text className={classes.ctaText}>
                {signedIn
                  ? 'Your session is active — pick up where you left off.'
                  : 'Sign in with the account your administrator gave you.'}
              </Text>
              <Button component={Link} to={primary.to} size="lg" mt="xl" rightSection={<primary.icon size={18} />}>
                {primary.label}
              </Button>
            </Reveal>
          </Container>
        </section>
      </main>

      <footer className={classes.footer}>
        <Container size="lg" className={classes.footerInner}>
          <Logo inverted />
          <Text size="xs" c="ink.4">
            Gridora · warehouse floor control · demonstration system with synthetic data
          </Text>
        </Container>
      </footer>
    </div>
  );
}

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children: string }) {
  return (
    <div className={classes.sectionHeading}>
      <span className={classes.sectionEyebrow}>{eyebrow}</span>
      <Title order={2} className={classes.sectionTitle}>
        {title}
      </Title>
      <Text c="dimmed" className={classes.sectionLead}>
        {children}
      </Text>
    </div>
  );
}
