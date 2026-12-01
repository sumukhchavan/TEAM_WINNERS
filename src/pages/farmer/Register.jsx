import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CROP_CATEGORIES, CROPS, LANGS, STATES, locName } from '../../data/catalog'
import { Button, Card, PageTitle, VoiceField } from '../../components/ui'
import { useApp } from '../../context/AppContext'

const STEPS = ['Profile', 'Location', 'Crops', 'Channel', 'Done']

/* Reusable themed label — always readable in both modes */
function FLabel({ children }) {
  return (
    <label
      className="text-xs font-semibold block mb-1"
      style={{ color: 'var(--text-secondary)' }}
    >
      {children}
    </label>
  )
}

/* Reusable themed select — never goes dark:bg-stone-900 */
const selectStyle = {
  width: '100%',
  borderRadius: 10,
  border: '1.5px solid var(--border-strong)',
  padding: '10px 14px',
  fontSize: 14,
  background: 'var(--surface)',
  color: 'var(--text-primary)',
  outline: 'none',
  marginTop: 2,
}

export default function FarmerRegister() {
  const { lang, setLang, setUser, user, pushSms, t, notify, setData } = useApp()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    state: user?.state || 'KA',
    district: user?.district || 'bengaluru_urban',
    village: user?.village || '',
    language: lang,
    category: 'cereals',
    crops: user?.crops || [],
    channel: 'app',
  })
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const districts = STATES.find((s) => s.id === form.state)?.districts || []
  const cropList = CROPS.filter((c) => c.category === form.category)

  const valid = () => {
    if (step === 0) return form.name.length > 2 && form.mobile.length === 10
    if (step === 1) return form.village.length > 1
    if (step === 2) return form.crops.length > 0
    return true
  }

  const finish = () => {
    const profile = {
      ...user,
      ...form,
      role: 'farmer',
      onboarded: true,
      id: user?.id || `f-${Date.now()}`,
    }
    setUser(profile)
    setLang(form.language)
    setData((d) => ({ ...d, farmers: [profile, ...(d.farmers || []).filter((f) => f.id !== profile.id)] }))
    const sms = langPack(form.language, form.name)
    pushSms(sms, form.mobile)
    notify('Registration SMS sent (simulated).')
    setStep(4)
  }

  return (
    <div>
      <PageTitle title="Farmer registration" subtitle="Also simulate register by SMS or missed call — same profile, different channel." />

      {/* Step progress bar */}
      <div className="mb-4 flex gap-1">
        {STEPS.map((s, i) => (
          <div
            key={s}
            title={s}
            className="h-2 flex-1 rounded-full transition-colors"
            style={{ background: i <= step ? 'var(--role)' : 'var(--border-strong)' }}
          />
        ))}
      </div>

      {step < 4 && (
        <Card className="space-y-4">

          {/* ── Step 0: Profile ───────────────────────────────────────── */}
          {step === 0 && (
            <div className="space-y-3">
              <VoiceField label="Farmer name" value={form.name} onChange={(v) => set('name', v)} />
              <VoiceField label="Mobile number (10 digits)" value={form.mobile} onChange={(v) => set('mobile', v)} type="tel" />
              <div>
                <FLabel>Preferred language</FLabel>
                <select
                  value={form.language}
                  onChange={(e) => set('language', e.target.value)}
                  style={selectStyle}
                >
                  {LANGS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label} ({l.native})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* ── Step 1: Location ─────────────────────────────────────── */}
          {step === 1 && (
            <div className="space-y-3">
              <div>
                <FLabel>State</FLabel>
                <select
                  value={form.state}
                  onChange={(e) => {
                    const st = e.target.value
                    const defDist = STATES.find((s) => s.id === st)?.districts[0]?.id || ''
                    setForm((f) => ({ ...f, state: st, district: defDist }))
                  }}
                  style={selectStyle}
                >
                  {STATES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {locName(s.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FLabel>District</FLabel>
                <select
                  value={form.district}
                  onChange={(e) => set('district', e.target.value)}
                  style={selectStyle}
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {locName(d.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <VoiceField label="Village" value={form.village} onChange={(v) => set('village', v)} />
            </div>
          )}

          {/* ── Step 2: Crops ─────────────────────────────────────────── */}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <FLabel>Crop category</FLabel>
                <select
                  value={form.category}
                  onChange={(e) => set('category', e.target.value)}
                  style={selectStyle}
                >
                  {CROP_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {locName(c.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FLabel>Select specific crops</FLabel>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cropList.map((c) => {
                    const checked = form.crops.includes(c.id)
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          const next = checked
                            ? form.crops.filter((x) => x !== c.id)
                            : [...form.crops, c.id]
                          set('crops', next)
                        }}
                        style={
                          checked
                            ? { background: 'var(--primary-soft)', color: 'var(--primary-dark)', borderColor: 'var(--primary)' }
                            : { background: 'var(--surface)', color: 'var(--text-secondary)', borderColor: 'var(--border-strong)' }
                        }
                        className="rounded-xl border-2 p-2 text-xs font-semibold transition-all hover:scale-[1.02]"
                      >
                        {locName(c.name, lang)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Channel ───────────────────────────────────────── */}
          {step === 3 && (
            <div className="space-y-3">
              <p
                className="text-xs font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Choose simulated registration channel
              </p>
              {[
                ['app', 'Smart App registration (Full touch UI)'],
                ['sms', 'Simulate SMS registration ("JOIN <name> <village>")'],
                ['missed', 'Simulate Missed-Call callback IVR registration'],
              ].map(([ch, desc]) => (
                <label
                  key={ch}
                  className="flex items-center gap-2 rounded-xl border-2 p-3 text-xs cursor-pointer transition-all hover:scale-[1.01]"
                  style={{
                    borderColor: form.channel === ch ? 'var(--primary)' : 'var(--border-strong)',
                    background: form.channel === ch ? 'var(--primary-soft)' : 'var(--surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <input
                    type="radio"
                    name="channel"
                    value={ch}
                    checked={form.channel === ch}
                    onChange={(e) => set('channel', e.target.value)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span style={{ color: 'var(--text-primary)', fontWeight: form.channel === ch ? 600 : 400 }}>
                    {desc}
                  </span>
                </label>
              ))}
            </div>
          )}

          {/* ── Nav buttons ───────────────────────────────────────────── */}
          <div
            className="flex justify-between border-t pt-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              {t('back')}
            </Button>
            {step < 3 ? (
              <Button disabled={!valid()} onClick={() => setStep((s) => s + 1)}>
                {t('next')}
              </Button>
            ) : (
              <Button onClick={finish}>Finish Registration</Button>
            )}
          </div>
        </Card>
      )}

      {/* ── Success ───────────────────────────────────────────────────── */}
      {step === 4 && (
        <Card className="text-center space-y-4">
          <p className="font-display text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Namaste, {form.name}!
          </p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Registration successful. Confirmation SMS has been simulated:
          </p>
          <p
            className="mx-auto max-w-sm rounded-xl p-4 text-left font-mono text-xs leading-relaxed shadow-lg"
            style={{ background: 'var(--surface-2)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' }}
          >
            {langPack(form.language, form.name)}
          </p>
          <Button onClick={() => nav('/farmer')}>
            Open Farmer Dashboard →
          </Button>
        </Card>
      )}
    </div>
  )
}

function langPack(lang, name) {
  const m = {
    en: `KisanSetu: Welcome ${name}. Reply PRICE WHEAT for rates. Source: Agmarknet. (demo)`,
    hi: `किसानसेतु: नमस्ते ${name}. भाव के लिए PRICE WHEAT भेजें. स्रोत: Agmarknet.`,
    kn: `ಕಿಸಾನ್‌ಸೇತು: ನಮಸ್ಕಾರ ${name}. ದರಕ್ಕಾಗಿ PRICE WHEAT ಕಳುಹಿಸಿ. ಮೂಲ: Agmarknet.`,
    mr: `किसानसेतु: नमस्कार ${name}. भाव PRICE WHEAT. स्रोत: Agmarknet.`,
    pa: `ਕਿਸਾਨਸੇਤੂ: ਸਤ ਸ੍ਰੀ ਅਕਾਲ ${name}. PRICE WHEAT ਭੇਜੋ. ਸਰੋਤ: Agmarknet.`,
    ta: `கிசான்சேது: வணக்கம் ${name}. PRICE WHEAT அனுப்பவும். ஆதாரம்: Agmarknet.`,
    te: `కిసాన్‌సేతు: నమస్కారం ${name}. ధరల కోసం PRICE WHEAT అని పంపండి. మూలం: Agmarknet.`,
  }
  return m[lang] || m.en
}
