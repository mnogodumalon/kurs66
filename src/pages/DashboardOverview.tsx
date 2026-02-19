import { useEffect, useState } from 'react';
import { LivingAppsService } from '@/services/livingAppsService';
import type { Dozenten, Teilnehmer, Raeume, Kurse, Anmeldungen } from '@/types/app';
import { GraduationCap, Users, DoorOpen, BookOpen, ClipboardList, CheckCircle, Clock, Euro } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

interface Stats {
  dozenten: Dozenten[];
  teilnehmer: Teilnehmer[];
  raeume: Raeume[];
  kurse: Kurse[];
  anmeldungen: Anmeldungen[];
}

const STATUS_LABELS: Record<string, string> = {
  geplant: 'Geplant',
  aktiv: 'Aktiv',
  abgeschlossen: 'Abgeschlossen',
  abgesagt: 'Abgesagt',
};

const STATUS_COLORS: Record<string, string> = {
  geplant: 'hsl(220, 70%, 50%)',
  aktiv: 'hsl(142, 60%, 40%)',
  abgeschlossen: 'hsl(220, 9%, 55%)',
  abgesagt: 'hsl(0, 84%, 60%)',
};

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  loading,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  loading?: boolean;
}) {
  return (
    <div className="card-glass rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: accent || 'var(--gradient-primary)' }}
        >
          <Icon size={16} style={{ color: 'white' }} />
        </div>
      </div>
      <div>
        <p className="text-3xl font-bold tracking-tight text-foreground">
          {loading ? <span className="inline-block w-12 h-8 bg-muted animate-pulse rounded-lg" /> : value}
        </p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  );
}

export default function DashboardOverview() {
  const [data, setData] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [dozenten, teilnehmer, raeume, kurse, anmeldungen] = await Promise.all([
          LivingAppsService.getDozenten(),
          LivingAppsService.getTeilnehmer(),
          LivingAppsService.getRaeume(),
          LivingAppsService.getKurse(),
          LivingAppsService.getAnmeldungen(),
        ]);
        setData({ dozenten, teilnehmer, raeume, kurse, anmeldungen });
      } catch (e) {
        console.error('Failed to load stats:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const kurseByStatus =
    data
      ? Object.entries(
          data.kurse.reduce<Record<string, number>>((acc, k) => {
            const s = k.fields.status || 'geplant';
            acc[s] = (acc[s] || 0) + 1;
            return acc;
          }, {})
        ).map(([key, count]) => ({
          name: STATUS_LABELS[key] || key,
          count,
          color: STATUS_COLORS[key] || '#888',
        }))
      : [];

  const aktiveKurse = data?.kurse.filter(k => k.fields.status === 'aktiv').length ?? 0;
  const bezahlteAnmeldungen = data?.anmeldungen.filter(a => a.fields.bezahlt).length ?? 0;
  const offeneAnmeldungen = (data?.anmeldungen.length ?? 0) - bezahlteAnmeldungen;

  const gesamtUmsatz =
    data
      ? data.anmeldungen
          .filter(a => a.fields.bezahlt)
          .reduce((sum, a) => {
            const kurs = data.kurse.find(k => a.fields.kurs?.includes(k.record_id));
            return sum + (kurs?.fields.preis ?? 0);
          }, 0)
      : 0;

  const upcomingKurse = data
    ? [...data.kurse]
        .filter(k => k.fields.startdatum && k.fields.status !== 'abgesagt')
        .sort((a, b) => (a.fields.startdatum ?? '').localeCompare(b.fields.startdatum ?? ''))
        .slice(0, 5)
    : [];

  const anmeldungenPieData = [
    { name: 'Bezahlt', value: bezahlteAnmeldungen, color: 'hsl(142, 60%, 40%)' },
    { name: 'Offen', value: offeneAnmeldungen, color: 'hsl(38, 90%, 50%)' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Banner */}
      <div
        className="rounded-2xl p-8 relative overflow-hidden"
        style={{ background: 'var(--gradient-hero)' }}
      >
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white, transparent 60%)' }}
        />
        <div className="relative z-10">
          <p
            className="text-sm font-semibold uppercase tracking-widest mb-2"
            style={{ color: 'hsl(243, 75%, 80%)' }}
          >
            Kursverwaltungssystem
          </p>
          <h1 className="text-4xl font-bold mb-3 tracking-tight" style={{ color: 'white' }}>
            Willkommen zurück
          </h1>
          <p className="text-base max-w-md" style={{ color: 'hsl(220, 40%, 80%)' }}>
            Verwalten Sie Kurse, Dozenten, Teilnehmer und Räume an einem Ort.
          </p>
          <div className="flex flex-wrap gap-6 mt-6">
            <div>
              <p className="text-2xl font-bold" style={{ color: 'white' }}>
                {loading ? '—' : data?.kurse.length ?? 0}
              </p>
              <p className="text-xs" style={{ color: 'hsl(220, 40%, 75%)' }}>Kurse gesamt</p>
            </div>
            <div className="w-px" style={{ background: 'hsl(243, 50%, 50%)' }} />
            <div>
              <p className="text-2xl font-bold" style={{ color: 'white' }}>
                {loading ? '—' : aktiveKurse}
              </p>
              <p className="text-xs" style={{ color: 'hsl(220, 40%, 75%)' }}>Aktive Kurse</p>
            </div>
            <div className="w-px" style={{ background: 'hsl(243, 50%, 50%)' }} />
            <div>
              <p className="text-2xl font-bold" style={{ color: 'white' }}>
                {loading ? '—' : `${gesamtUmsatz.toLocaleString('de-DE')} €`}
              </p>
              <p className="text-xs" style={{ color: 'hsl(220, 40%, 75%)' }}>Umsatz (bezahlt)</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          icon={GraduationCap}
          label="Dozenten"
          value={loading ? '...' : data?.dozenten.length ?? 0}
          sub="Lehrkräfte"
          accent="linear-gradient(135deg, hsl(243,75%,40%), hsl(243,75%,55%))"
          loading={loading}
        />
        <KpiCard
          icon={Users}
          label="Teilnehmer"
          value={loading ? '...' : data?.teilnehmer.length ?? 0}
          sub="Registriert"
          accent="linear-gradient(135deg, hsl(196,80%,35%), hsl(196,80%,50%))"
          loading={loading}
        />
        <KpiCard
          icon={DoorOpen}
          label="Räume"
          value={loading ? '...' : data?.raeume.length ?? 0}
          sub="Verfügbar"
          accent="linear-gradient(135deg, hsl(142,60%,33%), hsl(142,60%,45%))"
          loading={loading}
        />
        <KpiCard
          icon={ClipboardList}
          label="Anmeldungen"
          value={loading ? '...' : data?.anmeldungen.length ?? 0}
          sub={`${bezahlteAnmeldungen} bezahlt`}
          accent="linear-gradient(135deg, hsl(38,90%,45%), hsl(38,90%,58%))"
          loading={loading}
        />
        <KpiCard
          icon={Euro}
          label="Umsatz"
          value={loading ? '...' : `${gesamtUmsatz.toLocaleString('de-DE')} €`}
          sub="Aus Anmeldungen"
          accent="linear-gradient(135deg, hsl(340,75%,45%), hsl(340,75%,58%))"
          loading={loading}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-glass rounded-2xl p-6">
          <h2 className="text-base font-bold mb-1 tracking-tight">Kurse nach Status</h2>
          <p className="text-xs text-muted-foreground mb-5">Verteilung aller Kurse</p>
          {kurseByStatus.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Noch keine Kurse vorhanden
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={kurseByStatus} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fontFamily: 'Space Grotesk' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fontFamily: 'Space Grotesk' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    fontFamily: 'Space Grotesk',
                    fontSize: 12,
                    borderRadius: 8,
                    border: '1px solid hsl(220, 13%, 88%)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                />
                <Bar dataKey="count" name="Kurse" radius={[6, 6, 0, 0]}>
                  {kurseByStatus.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card-glass rounded-2xl p-6">
          <h2 className="text-base font-bold mb-1 tracking-tight">Zahlungsstatus</h2>
          <p className="text-xs text-muted-foreground mb-5">Anmeldungen bezahlt/offen</p>
          {anmeldungenPieData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Noch keine Anmeldungen
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={anmeldungenPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {anmeldungenPieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    fontFamily: 'Space Grotesk',
                    fontSize: 12,
                    borderRadius: 8,
                    border: '1px solid hsl(220, 13%, 88%)',
                  }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontFamily: 'Space Grotesk', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="mt-2 flex justify-around">
            <div className="text-center">
              <p className="text-xl font-bold" style={{ color: 'hsl(142, 60%, 40%)' }}>{bezahlteAnmeldungen}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 justify-center">
                <CheckCircle size={10} /> Bezahlt
              </p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold" style={{ color: 'hsl(38, 90%, 50%)' }}>{offeneAnmeldungen}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 justify-center">
                <Clock size={10} /> Offen
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Courses */}
      <div className="card-glass rounded-2xl p-6">
        <h2 className="text-base font-bold mb-1 tracking-tight">Nächste Kurse</h2>
        <p className="text-xs text-muted-foreground mb-5">Kommende und laufende Kurse nach Datum</p>
        {upcomingKurse.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">Noch keine Kurse geplant.</p>
        ) : (
          <div className="space-y-3">
            {upcomingKurse.map(kurs => {
              const status = kurs.fields.status || 'geplant';
              return (
                <div
                  key={kurs.record_id}
                  className="flex items-center gap-4 p-4 rounded-xl"
                  style={{ background: 'hsl(220, 20%, 97%)', border: '1px solid hsl(220, 13%, 91%)' }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'var(--gradient-primary)' }}
                  >
                    <BookOpen size={16} style={{ color: 'white' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{kurs.fields.titel}</p>
                    <p className="text-xs text-muted-foreground">
                      {kurs.fields.startdatum
                        ? format(parseISO(kurs.fields.startdatum), 'dd. MMMM yyyy', { locale: de })
                        : '—'}
                      {kurs.fields.enddatum
                        ? ` → ${format(parseISO(kurs.fields.enddatum), 'dd. MMMM yyyy', { locale: de })}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {kurs.fields.preis != null && (
                      <span className="text-sm font-semibold text-muted-foreground">
                        {kurs.fields.preis.toLocaleString('de-DE')} €
                      </span>
                    )}
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border status-${status}`}>
                      {STATUS_LABELS[status] || status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
