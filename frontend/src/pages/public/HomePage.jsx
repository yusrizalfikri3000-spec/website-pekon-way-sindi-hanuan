import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileCheck2,
  MapPin,
  MessageSquareWarning,
  MoonStar,
  ShoppingBag,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { apiRequest, formatDateId, formatRupiah } from '../../lib/api';
import { PekonMap } from '../../components/Charts';

export default function HomePage() {
  const { bootstrap, settings, refreshSite } = useSite();
  const [slideIdx, setSlideIdx] = useState(0);
  const [pollSelected, setPollSelected] = useState(null);
  const [pollVoted, setPollVoted] = useState(false);
  const [pollError, setPollError] = useState('');

  const modules = settings.modules_enabled || {};
  const articles = bootstrap?.featuredArticles || [];
  const heroArticles = articles.filter((a) => a.is_featured).length > 0 ? articles.filter((a) => a.is_featured) : articles.slice(0, 3);
  const officials = bootstrap?.officials || [];
  const stats = bootstrap?.statsSummary || {};
  const apbp = bootstrap?.apbp || { summary: {}, fiscal_year: 2026 };
  const poll = bootstrap?.activePoll;
  const places = bootstrap?.places || [];
  const lapak = bootstrap?.lapakPreview || [];
  const prayer = bootstrap?.prayerTimes || settings.prayer_times || {};
  const workingHours = Array.isArray(settings.working_hours) ? settings.working_hours : [];

  useEffect(() => {
    if (heroArticles.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroArticles.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroArticles.length]);

  const handleVote = async (e) => {
    e.preventDefault();
    if (!pollSelected || !poll) return;
    try {
      setPollError('');
      await apiRequest(`/api/public/polls/${poll.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId: pollSelected }),
      });
      setPollVoted(true);
      refreshSite();
    } catch (err) {
      setPollError(err.message);
    }
  };

  const currentHero = heroArticles[slideIdx];
  const totalPollVotes = poll?.options?.reduce((acc, o) => acc + Number(o.votes || 0), 0) || 0;

  const pendapatanPct = apbp.summary?.pendapatan?.budget
    ? Math.min(100, Math.round((apbp.summary.pendapatan.realized / apbp.summary.pendapatan.budget) * 100))
    : 0;
  const belanjaPct = apbp.summary?.belanja?.budget
    ? Math.min(100, Math.round((apbp.summary.belanja.realized / apbp.summary.belanja.budget) * 100))
    : 0;

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-slate-900 text-white overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${currentHero?.image_url || settings.hero_banner_url || '/uploads/defaults/banner-pekon.svg'}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-teal-950/60" />

        <div className="relative max-w-7xl mx-auto px-4 py-14 sm:py-20 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold">
              <span>Portal Resmi Pemerintah Pekon</span>
              <span>•</span>
              <span>{settings.kabupaten || 'Pesisir Barat'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Website Resmi <span className="text-teal-300">{settings.pekon_name || 'Pekon Way Sindi Hanuan'}</span>
            </h1>

            <p className="text-slate-200 text-sm sm:text-base max-w-2xl leading-relaxed">
              {settings.tagline || 'Sistem Informasi & Pelayanan Digital Pemerintah Pekon Way Sindi Hanuan'}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/layanan"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-pekon-primary hover:opacity-95 text-white font-bold text-sm shadow-lg transition"
              >
                <FileCheck2 className="w-4 h-4" />
                Layanan Mandiri Warga
              </Link>
              <Link
                to="/apbp"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 text-white font-semibold text-sm transition"
              >
                <Wallet className="w-4 h-4" />
                Transparansi APBP
              </Link>
              <Link
                to="/peta-wisata"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
              >
                <Compass className="w-4 h-4" />
                Jelajah Wisata
              </Link>
            </div>
          </div>

          {/* Featured News Slider Card */}
          {currentHero && (
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl overflow-hidden shadow-2xl">
                <div className="relative aspect-video bg-slate-800">
                  <img
                    src={currentHero.image_url || '/uploads/defaults/news-blt.svg'}
                    alt={currentHero.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-bold">
                    {currentHero.category}
                  </span>
                  {heroArticles.length > 1 && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSlideIdx((prev) => (prev - 1 + heroArticles.length) % heroArticles.length)}
                        className="p-1.5 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((prev) => (prev + 1) % heroArticles.length)}
                        className="p-1.5 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-teal-200 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDateId(currentHero.published_at)}</span>
                  </div>
                  <Link to={`/berita/${currentHero.slug}`} className="block font-bold text-base sm:text-lg text-white hover:text-teal-300 line-clamp-2">
                    {currentHero.title}
                  </Link>
                  <p className="text-xs sm:text-sm text-slate-300 line-clamp-2">{currentHero.excerpt}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* QUICK STATS KPI BAR */}
      {modules.show_stats !== false && (
        <section className="max-w-7xl mx-auto px-4 -mt-8 relative z-20">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900">{(stats.total_population || 0).toLocaleString('id-ID')}</div>
                <div className="text-xs text-slate-500 font-medium">Total Penduduk (Jiwa)</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900">{(stats.total_kk || 0).toLocaleString('id-ID')}</div>
                <div className="text-xs text-slate-500 font-medium">Kepala Keluarga (KK)</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900">{stats.total_hamlets || 0}</div>
                <div className="text-xs text-slate-500 font-medium">Jumlah {settings.hamlet_title || 'Pemangku'}</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900">{settings.idm_status || 'Maju'}</div>
                <div className="text-xs text-slate-500 font-medium">Status IDM ({settings.idm_skor || '0.7428'})</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SAMBUTAN PERATIN */}
      {modules.show_sambutan !== false && (
        <section className="max-w-7xl mx-auto px-4 mt-10">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 flex flex-col items-center text-center">
              <img
                src={settings.sambutan_foto || '/uploads/defaults/avatar-peratin.svg'}
                alt={settings.sambutan_nama}
                className="w-40 h-40 rounded-2xl object-cover shadow-md border-4 border-teal-50"
              />
              <h3 className="mt-3 font-bold text-slate-900">{settings.sambutan_nama}</h3>
              <span className="text-xs font-semibold text-pekon-primary">{settings.sambutan_jabatan}</span>
            </div>
            <div className="md:col-span-9 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold uppercase tracking-wider">
                Sambutan {settings.head_title || 'Peratin'}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900">{settings.sambutan_judul}</h2>
              <div className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {settings.sambutan_isi}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MAIN CONTENT + SIDEBAR (BERITA & WIDGET LAYANAN) */}
      <section className="max-w-7xl mx-auto px-4 mt-12 grid lg:grid-cols-12 gap-8">
        {/* Berita Pekon */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Berita Pekon Terbaru</h2>
              <p className="text-sm text-slate-500">Informasi kegiatan, pengumuman, dan pembangunan pekon</p>
            </div>
            <Link to="/berita" className="inline-flex items-center gap-1 text-sm font-bold text-pekon-primary hover:underline">
              Lihat Semua <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            {articles.slice(0, 6).map((art) => (
              <article
                key={art.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                <Link to={`/berita/${art.slug}`} className="relative aspect-video bg-slate-100 overflow-hidden block">
                  <img
                    src={art.image_url || '/uploads/defaults/news-blt.svg'}
                    alt={art.title}
                    className="w-full h-full object-cover hover:scale-105 transition duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-pekon-primary text-white text-xs font-semibold">
                    {art.category}
                  </span>
                </Link>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateId(art.published_at)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {art.views}
                      </span>
                    </div>
                    <Link to={`/berita/${art.slug}`} className="font-bold text-slate-900 hover:text-pekon-primary line-clamp-2 block">
                      {art.title}
                    </Link>
                    <p className="text-xs text-slate-600 line-clamp-3">{art.excerpt}</p>
                  </div>
                  <Link to={`/berita/${art.slug}`} className="text-xs font-bold text-pekon-primary inline-flex items-center gap-1 hover:underline">
                    Baca selengkapnya <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Sidebar Widgets (Matches gihamsukamaju.com) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Layanan Mandiri & Pengaduan */}
          {modules.show_layanan !== false && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-pekon-primary" />
                Layanan Mandiri Warga
              </h3>
              <p className="text-xs text-slate-600">
                Ajukan surat keterangan secara online atau sampaikan pengaduan & aspirasi Anda kepada Pemerintah Pekon.
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                <Link
                  to="/layanan?tab=surat"
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-pekon-primary text-white font-semibold text-sm hover:opacity-95 transition"
                >
                  <span>Buat Permohonan Surat</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/layanan?tab=lacak"
                  className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 transition"
                >
                  <span>Cek Status Surat (NIK / Tiket)</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/layanan?tab=pengaduan"
                  className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-sm hover:bg-amber-100 transition"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareWarning className="w-4 h-4" />
                    Pengaduan Masyarakat
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Jadwal Sholat Otomatis */}
          {modules.show_prayer_times !== false && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                    <MoonStar className="w-5 h-5 text-pekon-primary" />
                    Jadwal Sholat
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {prayer.location || 'Kab. Pesisir Barat'} {prayer.tanggal_label ? `• ${prayer.tanggal_label}` : ''}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 shrink-0">
                  {prayer.mode === 'manual' ? 'Manual' : 'Otomatis API'}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2 text-center">
                {[
                  ...(prayer.imsak ? [['Imsak', prayer.imsak]] : []),
                  ['Subuh', prayer.subuh || '04:30'],
                  ['Dzuhur', prayer.dzuhur || '12:09'],
                  ['Ashar', prayer.ashar || '15:35'],
                  ['Maghrib', prayer.maghrib || '18:21'],
                  ['Isya', prayer.isya || '19:36'],
                ].map(([label, time]) => (
                  <div key={label} className="bg-teal-50/70 border border-teal-100 rounded-xl py-2 px-1">
                    <div className="text-[10px] font-semibold text-teal-700">{label}</div>
                    <div className="text-xs font-extrabold text-slate-900 mt-0.5">{time}</div>
                  </div>
                ))}
              </div>
              {prayer.source && (
                <div className="text-[10px] text-slate-400 text-right">Sumber: {prayer.source}</div>
              )}
            </div>
          )}

          {/* Jam Kerja & Lokasi Kantor Pekon */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-pekon-primary" />
              Jam Kerja Kantor Pekon
            </h3>
            <div className="space-y-2 text-xs">
              {workingHours.map((item) => (
                <div key={item.day} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <span className="font-semibold text-slate-700">{item.day}</span>
                  <span className={`font-medium ${item.open ? 'text-emerald-700' : 'text-rose-600'}`}>{item.hours}</span>
                </div>
              ))}
            </div>
            {modules.show_map !== false && (
              <div className="pt-1 space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-pekon-primary" />
                  Lokasi Kantor Pekon
                </div>
                <PekonMap
                  center={[Number(settings.map_lat) || -5.0683, Number(settings.map_lng) || 103.925]}
                  zoom={Number(settings.map_zoom) || 14}
                  places={places.slice(0, 3)}
                  height="190px"
                />
              </div>
            )}
          </div>

          {/* Polling Warga */}
          {modules.show_polling !== false && poll && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                <Vote className="w-5 h-5 text-pekon-primary" />
                Jajak Pendapat Warga
              </h3>
              <p className="text-xs font-medium text-slate-700">{poll.question}</p>

              {!pollVoted ? (
                <form onSubmit={handleVote} className="space-y-2">
                  {poll.options?.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                        pollSelected === opt.id ? 'border-teal-600 bg-teal-50 font-semibold' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pollOption"
                        value={opt.id}
                        checked={pollSelected === opt.id}
                        onChange={() => setPollSelected(opt.id)}
                        className="accent-teal-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                  {pollError && <p className="text-xs text-rose-600">{pollError}</p>}
                  <button
                    type="submit"
                    disabled={!pollSelected}
                    className="w-full py-2 rounded-xl bg-pekon-primary text-white text-xs font-bold disabled:opacity-50"
                  >
                    Kirim Pilihan
                  </button>
                </form>
              ) : (
                <div className="space-y-2.5 pt-1">
                  {poll.options?.map((opt) => {
                    const pct = totalPollVotes ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
                    return (
                      <div key={opt.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{opt.label}</span>
                          <span className="font-bold text-slate-900">{pct}% ({opt.votes})</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-pekon-primary rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  <p className="text-[11px] text-emerald-700 font-medium">Terima kasih atas partisipasi Anda! ({totalPollVotes} suara)</p>
                </div>
              )}
            </div>
          )}
        </aside>
      </section>

      {/* APARATUR PEMERINTAH PEKON */}
      {modules.show_officials !== false && officials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 mt-14">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Aparatur Pemerintah Pekon</h2>
              <p className="text-sm text-slate-500">Perangkat pekon yang siap melayani masyarakat</p>
            </div>
            <Link to="/pemerintahan" className="text-sm font-bold text-pekon-primary hover:underline inline-flex items-center gap-1">
              Selengkapnya <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {officials.slice(0, 6).map((off) => (
              <div key={off.id} className="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm hover:shadow-md transition">
                <img
                  src={off.photo_url || '/uploads/defaults/avatar-staff.svg'}
                  alt={off.name}
                  className="w-20 h-20 rounded-2xl object-cover mx-auto border border-slate-100"
                />
                <h4 className="mt-3 font-bold text-slate-900 text-xs sm:text-sm line-clamp-2">{off.name}</h4>
                <p className="text-[11px] text-pekon-primary font-semibold mt-1 line-clamp-2">{off.position}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TRANSPARANSI APBP SUMMARY */}
      {modules.show_apbp !== false && (
        <section className="max-w-7xl mx-auto px-4 mt-14">
          <div className="bg-gradient-to-br from-slate-900 to-teal-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Keterbukaan Informasi Anggaran</span>
                <h2 className="text-2xl font-extrabold mt-1">Transparansi APBP Tahun {apbp.fiscal_year}</h2>
              </div>
              <Link
                to="/apbp"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-teal-50 transition self-start"
              >
                Rincian APBP Lengkap <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-teal-200">APBP Pendapatan</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-500/30 text-xs font-bold">{pendapatanPct}% Terealisasi</span>
                </div>
                <div className="text-2xl font-extrabold">{formatRupiah(apbp.summary?.pendapatan?.budget)}</div>
                <div className="text-xs text-slate-300">Realisasi: {formatRupiah(apbp.summary?.pendapatan?.realized)}</div>
                <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-400 rounded-full" style={{ width: `${pendapatanPct}%` }} />
                </div>
              </div>

              <div className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-amber-200">APBP Pembelanjaan</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/30 text-xs font-bold">{belanjaPct}% Terserap</span>
                </div>
                <div className="text-2xl font-extrabold">{formatRupiah(apbp.summary?.belanja?.budget)}</div>
                <div className="text-xs text-slate-300">Realisasi: {formatRupiah(apbp.summary?.belanja?.realized)}</div>
                <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${belanjaPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* LAPAK UMKM PEKON */}
      {modules.show_lapak !== false && lapak.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 mt-14">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-6 h-6 text-pekon-primary" />
                Lapak UMKM Warga Pekon
              </h2>
              <p className="text-sm text-slate-500">Produk unggulan hasil bumi & olahan kreatif masyarakat</p>
            </div>
            <Link to="/lapak" className="text-sm font-bold text-pekon-primary hover:underline inline-flex items-center gap-1">
              Semua Produk <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {lapak.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
                <img src={item.image_url || '/uploads/defaults/umkm-sample.svg'} alt={item.product_name} className="aspect-[4/3] w-full object-cover" />
                <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">{item.category}</span>
                    <h4 className="font-bold text-slate-900 text-sm mt-1.5 line-clamp-2">{item.product_name}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Oleh: {item.seller_name}</p>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="font-extrabold text-pekon-primary text-sm">
                      {formatRupiah(item.price)} <span className="text-[11px] font-normal text-slate-400">/ {item.unit}</span>
                    </span>
                    <a
                      href={`https://wa.me/${item.seller_phone}?text=${encodeURIComponent(`Halo ${item.seller_name}, saya tertarik membeli ${item.product_name} di Lapak Pekon Way Sindi Hanuan.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Pesan WA
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
