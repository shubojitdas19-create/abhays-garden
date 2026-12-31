'use client'

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, CheckCircle2, ImagePlus, LockKeyhole, ShieldCheck, Sprout, X } from 'lucide-react'
import { getGrowerApplicationStatus, submitGrowerApplication } from '@/lib/api/storefront'

const nurseryTypes = [
  'Commercial ground nursery',
  'Home rooftop / terrace garden',
  'Micro-grower / hobbyist',
]

const specialties = ['Indoor', 'Flowering', 'Bonsai', 'Succulents', 'Herbs', 'Exotic aroids']
const inputClassName = 'mt-1.5 h-11 w-full rounded-xl border border-[#dfe3da] bg-[#fbfaf6] px-3.5 text-sm text-[#1A3325] outline-none transition placeholder:text-[#98a197] focus:border-[#527358] focus:ring-2 focus:ring-[#527358]/15'
const labelClassName = 'text-xs font-semibold text-[#304b37] sm:text-sm'

export function GrowerApplicationForm() {
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([])
  const [specialtyError, setSpecialtyError] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [photoError, setPhotoError] = useState('')
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [applicantName, setApplicantName] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [accountInput, setAccountInput] = useState('')
  const [appStatus, setAppStatus] = useState<{ status: string; sellerCode?: string | null; businessName?: string } | null>(null)
  const [aadhaarNumber, setAadhaarNumber] = useState('')
  const [aadhaarDocDataUrl, setAadhaarDocDataUrl] = useState('')
  const [aadhaarDocName, setAadhaarDocName] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [applicationReceived, setApplicationReceived] = useState(false)
  const confirmationRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const savedEmail = typeof window !== 'undefined' ? window.localStorage.getItem('arg_account_email') : null
    if (savedEmail && savedEmail.includes('@')) {
      setAccountEmail(savedEmail)
      setAccountInput(savedEmail)
      getGrowerApplicationStatus(savedEmail).then((res) => {
        if (res?.success && res.data) setAppStatus(res.data)
      })
    }
  }, [])

  function handleAccountLogin(e: FormEvent) {
    e.preventDefault()
    const clean = accountInput.trim().toLowerCase()
    if (!clean.includes('@')) return
    window.localStorage.setItem('arg_account_email', clean)
    setAccountEmail(clean)
    getGrowerApplicationStatus(clean).then((res) => {
      if (res?.success && res.data) setAppStatus(res.data)
      else setAppStatus(null)
    })
  }

  function handleAadhaarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Please upload Aadhaar card as JPG, PNG, or WebP.')
      return
    }
    setFormError('')
    setAadhaarDocName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const img = new window.Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxW = 900
        const scale = img.width > maxW ? maxW / img.width : 1
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          setAadhaarDocDataUrl(canvas.toDataURL('image/jpeg', 0.72))
        }
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    const urls = photos.map((photo) => URL.createObjectURL(photo))
    setPreviewUrls(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [photos])

  useEffect(() => {
    if (applicationReceived) confirmationRef.current?.showModal()
  }, [applicationReceived])

  function addPhotos(files: File[]) {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
    const imageFiles = files.filter((file) => allowedImageTypes.includes(file.type))
    if (imageFiles.length !== files.length) setPhotoError('Please select JPG, PNG, or WebP images only.')
    else if (photos.length + imageFiles.length > 5) setPhotoError('You can add up to 5 photos.')
    else setPhotoError('')

    const availableSlots = Math.max(0, 5 - photos.length)
    setPhotos((current) => [...current, ...imageFiles.slice(0, availableSlots)].slice(-5))
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    addPhotos(Array.from(event.currentTarget.files ?? []))
    event.currentTarget.value = ''
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    addPhotos(Array.from(event.dataTransfer.files))
  }

  function toggleSpecialty(specialty: string) {
    setSelectedSpecialties((current) => {
      const next = current.includes(specialty)
        ? current.filter((item) => item !== specialty)
        : [...current, specialty]
      if (next.length) setSpecialtyError('')
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (!accountEmail) {
      setFormError('Please sign in with your My Account email above before applying.')
      return
    }
    if (!selectedSpecialties.length) {
      setSpecialtyError('Choose at least one specialty to continue.')
      document.getElementById('specialty-indoor')?.focus()
      return
    }
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '')
    if (cleanAadhaar.length !== 12) {
      setFormError('Please enter a valid 12-digit Aadhaar number.')
      return
    }
    if (!aadhaarDocDataUrl) {
      setFormError('Please upload a clear photo of your Aadhaar card for KYC verification.')
      return
    }
    if (!termsAccepted) {
      setFormError('Please accept the Seller Registration Terms & Conditions.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('ownerName') ?? '')
    const nurseryName = String(formData.get('nurseryName') ?? '')
    const phone = String(formData.get('whatsapp') ?? '')
    const email = accountEmail || String(formData.get('email') ?? '')
    const city = String(formData.get('city') ?? '')
    const address = String(formData.get('address') ?? '')
    const pin = String(formData.get('pin') ?? '')
    const nurseryType = String(formData.get('nurseryType') ?? '')

    setApplicantName(name)
    setIsSubmitting(true)

    try {
      const res = await submitGrowerApplication({
        name,
        phone,
        email,
        nurseryName,
        location: `${city}, ${pin}`,
        specialty: selectedSpecialties.join(', '),
        experienceYears: 3,
        plantTypes: nurseryType,
        message: address,
        aadhaarNumber: cleanAadhaar,
        aadhaarDocUrl: aadhaarDocDataUrl,
        termsAccepted: true,
        marketingConsent,
      })
      if (res?.success) {
        setAppStatus({ status: 'pending', businessName: nurseryName })
      }
    } catch (err) {
      console.warn('Inbound grower application error:', err)
    } finally {
      setIsSubmitting(false)
    }

    setApplicationReceived(true)
  }

  function closeConfirmation() {
    confirmationRef.current?.close()
  }

  return (
    <div className="min-w-0 space-y-5">
      <div className="rounded-[1.5rem] border border-[#dfe4dc] bg-[#f4f7f1] p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#365440]">
              <LockKeyhole className="size-3.5" /> Step 1: My Account Sign-In
            </p>
            <p className="mt-1 text-xs text-[#5c6a5f]">
              {accountEmail
                ? `Signed in as ${accountEmail}. Your approval status & Seller ID appear here.`
                : 'Sign in with your email first so you can track approval and view your Seller ID here.'}
            </p>
          </div>
          {accountEmail && (
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem('arg_account_email')
                setAccountEmail('')
                setAppStatus(null)
              }}
              className="text-xs font-semibold text-[#527358] underline underline-offset-4"
            >
              Switch account
            </button>
          )}
        </div>
        {!accountEmail && (
          <form onSubmit={handleAccountLogin} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              required
              value={accountInput}
              onChange={(e) => setAccountInput(e.target.value)}
              placeholder="Enter your account email"
              className="h-10 flex-1 rounded-xl border border-[#cfd8cc] bg-white px-3.5 text-sm text-[#1A3325] outline-none focus:border-[#527358]"
            />
            <button type="submit" className="h-10 rounded-xl bg-[#1A3325] px-4 text-xs font-semibold text-white hover:bg-[#294735]">
              Continue with Email
            </button>
          </form>
        )}
        {appStatus && (
          <div className="mt-3 rounded-xl border border-[#cfd8cc] bg-white p-3.5 text-xs text-[#1A3325]">
            <p className="font-semibold">
              Application Status ({appStatus.businessName}):{' '}
              <span className="uppercase text-[#365440]">{appStatus.status}</span>
            </p>
            {appStatus.sellerCode && (
              <p className="mt-1 font-mono font-bold text-[#1A3325]">
                Official Seller ID: {appStatus.sellerCode}
              </p>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="rounded-[1.5rem] border border-[#e4e8df] bg-white p-4 shadow-[0_16px_45px_rgba(26,51,37,0.07)] sm:rounded-[2rem] sm:p-7 lg:p-8">
        <div className="mb-6 border-b border-[#ecefe9] pb-5 sm:mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#a65f2b]">Grower application</p>
          <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#1A3325]">Tell us about your garden</h3>
          <p className="mt-2 text-xs leading-5 text-[#68786b] sm:text-sm">Fields marked with <span className="text-[#a65f2b]">*</span> are required.</p>
        </div>

        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 sm:gap-y-5">
          <label className={labelClassName}>
            Nursery / garden name <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="nurseryName" autoComplete="organization" placeholder="e.g. Green Corner Garden" required />
          </label>
          <label className={labelClassName}>
            Owner name <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="ownerName" autoComplete="name" placeholder="Your full name" required />
          </label>
          <label className={labelClassName}>
            WhatsApp number <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" required />
          </label>
          <label className={labelClassName}>
            Email address <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="email" type="email" autoComplete="email" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} placeholder="you@example.com" required />
          </label>
          <label className={`${labelClassName} sm:col-span-2`}>
            Nursery type <span className="text-[#a65f2b]">*</span>
            <select className={`${inputClassName} appearance-none`} name="nurseryType" defaultValue="" required>
              <option value="" disabled>Select the option that fits best</option>
              {nurseryTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label className={`${labelClassName} sm:col-span-2`}>
            Nursery address <span className="text-[#a65f2b]">*</span>
            <textarea className="mt-1.5 min-h-24 w-full resize-y rounded-xl border border-[#dfe3da] bg-[#fbfaf6] px-3.5 py-3 text-sm text-[#1A3325] outline-none transition placeholder:text-[#98a197] focus:border-[#527358] focus:ring-2 focus:ring-[#527358]/15" name="address" autoComplete="street-address" placeholder="Street, neighbourhood, or a nearby landmark" required />
          </label>
          <label className={labelClassName}>
            City <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="city" autoComplete="address-level2" placeholder="e.g. Berhampore" required />
          </label>
          <label className={labelClassName}>
            PIN code <span className="text-[#a65f2b]">*</span>
            <input className={inputClassName} name="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} pattern="[0-9]{6}" placeholder="6-digit PIN" required />
          </label>
        </div>

        <fieldset className="mt-6">
          <legend className={labelClassName}>Main specialties <span className="text-[#a65f2b]">*</span></legend>
          <p className="mt-1 text-xs text-[#778078]">Select all that you grow.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {specialties.map((specialty, index) => {
              const id = `specialty-${index === 0 ? 'indoor' : specialty.toLowerCase().replaceAll(' ', '-')}`
              const checked = selectedSpecialties.includes(specialty)
              return (
                <label key={specialty} htmlFor={id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-within:ring-2 focus-within:ring-[#527358]/20 sm:text-sm ${checked ? 'border-[#527358] bg-[#edf2ea] text-[#1A3325]' : 'border-[#e2e5de] bg-[#fbfaf6] text-[#5d6a5f] hover:border-[#b8c6b6]'}`}>
                  <input id={id} type="checkbox" name="specialties" value={specialty} checked={checked} onChange={() => toggleSpecialty(specialty)} aria-describedby={specialtyError ? 'specialty-error' : undefined} className="sr-only" />
                  <span className={`flex size-4 shrink-0 items-center justify-center rounded border ${checked ? 'border-[#365440] bg-[#365440] text-white' : 'border-[#b9c2b8] bg-white'}`} aria-hidden="true">{checked && <Check className="size-3" />}</span>
                  {specialty}
                </label>
              )
            })}
          </div>
          {specialtyError && <p id="specialty-error" className="mt-2 text-xs font-medium text-[#a14432]" role="alert">{specialtyError}</p>}
        </fieldset>

        <div className="mt-6">
          <p className={labelClassName}>A glimpse of your nursery <span className="font-normal text-[#778078]">(optional)</span></p>
          <p id="photo-hint" className="mt-1 text-xs leading-5 text-[#778078]">Add up to 5 photos of your plants or growing space.</p>
          <label htmlFor="nursery-photos" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop} className="mt-3 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#bfcbbd] bg-[#fbfaf6] px-4 py-5 text-center transition-colors hover:border-[#527358] hover:bg-[#f4f6f1] focus-within:ring-2 focus-within:ring-[#527358]/20">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#e9efe6] text-[#527358]"><ImagePlus className="size-4.5" aria-hidden="true" /></span>
            <span className="mt-2 text-xs font-semibold text-[#365440]">Drop photos here or browse</span>
            <span className="mt-1 text-[11px] text-[#778078]">JPG, PNG or WebP · up to 5 images</span>
            <input id="nursery-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoChange} aria-describedby="photo-hint" className="sr-only" />
          </label>
          {photoError && <p className="mt-2 text-xs font-medium text-[#a14432]" role="alert">{photoError}</p>}
          {previewUrls.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Selected nursery photos">
              {previewUrls.map((url, index) => (
                <li key={`${photos[index]?.name}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl bg-[#e9efe6]">
                  <Image src={url} alt={`Nursery photo ${index + 1}`} fill unoptimized sizes="96px" className="object-cover" />
                  <button type="button" onClick={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))} className="absolute right-1 top-1 inline-flex size-7 items-center justify-center rounded-full bg-[#10271d]/85 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" aria-label={`Remove nursery photo ${index + 1}`}>
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

          <div className="mt-6 rounded-2xl border border-[#dfe4dc] bg-[#fbfaf6] p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1A3325]">
              <ShieldCheck className="size-4 text-[#365440]" />
              <span>Encrypted Aadhaar KYC Verification (Admin-Only Access)</span>
            </div>
            <label className={labelClassName}>
              12-Digit Aadhaar Number <span className="text-[#a65f2b]">*</span>
              <input
                className={inputClassName}
                type="text"
                inputMode="numeric"
                maxLength={12}
                pattern="[0-9]{12}"
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="Enter 12-digit Aadhaar number"
                required
              />
            </label>
            <div>
              <p className={labelClassName}>Upload Aadhaar Card Photo <span className="text-[#a65f2b]">*</span></p>
              <label className="mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#bfcbbd] bg-white px-4 py-3 text-xs text-[#365440] hover:border-[#527358]">
                <span>{aadhaarDocName ? `Selected: ${aadhaarDocName}` : 'Choose JPG, PNG, or WebP Aadhaar image'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAadhaarFileChange} className="sr-only" />
              </label>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-[#e4e8df] bg-[#f4f7f1] p-4 text-xs leading-6 text-[#415346] space-y-2">
            <p className="font-semibold text-[#1A3325]">Seller Registration Terms &amp; Conditions Summary</p>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Fees:</strong> ₹300 one-time registration fee + ₹50/year annual renewal (valid Jan 1–Dec 31; renewal reminder sent 1 month prior).</li>
              <li><strong>Commission &amp; Payout:</strong> 15% platform commission; payouts processed within 48 hours of delivery + ₹15/parcel packaging allowance.</li>
              <li><strong>Packaging &amp; Claims:</strong> Dispatch within 5 days, attach mandatory care &amp; unboxing stickers and plant ID tag. 24-hour unboxing video policy applies for wrong/damaged claims.</li>
              <li><strong>Data Security:</strong> Your Aadhaar details are encrypted at rest and accessible only to authorized platform administrators inside a secure verification screen.</li>
            </ul>
            <label className="flex items-start gap-2.5 pt-2 cursor-pointer text-[#1A3325]">
              <input type="checkbox" required checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#1A3325]" />
              <span>I have read and agree to the Seller Registration Terms &amp; Conditions and consent to secure Aadhaar KYC verification. <span className="text-[#a65f2b]">*</span></span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer text-[#415346]">
              <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#1A3325]" />
              <span>I consent to receive seller updates, renewal reminders (1 month prior), and policy notices via Email and WhatsApp.</span>
            </label>
          </div>

          {formError && <p className="mt-4 text-xs font-medium text-[#a14432]" role="alert">{formError}</p>}

        <button type="submit" disabled={isSubmitting} className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1A3325] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#294735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3325] disabled:opacity-60">
          {isSubmitting ? 'Submitting Securely...' : 'Submit Grower Application'} <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </form>

      <dialog ref={confirmationRef} onClose={() => setApplicationReceived(false)} aria-labelledby="application-success-heading" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] border border-[#e5e8df] bg-[#fbfaf6] p-0 text-[#1A3325] shadow-2xl backdrop:bg-[#0f291e]/65">
        <div className="p-6 text-center sm:p-8">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#e8efe6] text-[#365440]"><CheckCircle2 className="size-7" aria-hidden="true" /></span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a65f2b]">Application preview</p>
          <h3 id="application-success-heading" className="mt-2 font-serif text-2xl font-semibold">Thank you{applicantName ? `, ${applicantName.split(' ')[0]}` : ''}.</h3>
          <p className="mt-3 text-sm leading-6 text-[#68786b]">Your details haven&apos;t been sent from this preview. To apply, contact our nursery team on WhatsApp and share your information with them.</p>
          <a href="https://wa.me/919476433880?text=Hello%2C%20I%27d%20like%20to%20apply%20to%20join%20as%20a%20grower." target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1A3325] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#294735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3325]">Continue on WhatsApp <Sprout className="size-4" aria-hidden="true" /></a>
          <button type="button" onClick={closeConfirmation} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[#dfe4dc] bg-white px-5 text-sm font-semibold text-[#365440] transition-colors hover:bg-[#f4f6f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3325]">Back to the page</button>
        </div>
      </dialog>
    </div>
  )
}
