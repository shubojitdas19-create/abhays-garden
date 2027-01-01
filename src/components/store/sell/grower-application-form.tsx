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
  const [showTermsModal, setShowTermsModal] = useState(false)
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

          <div className="mt-6 rounded-2xl border border-[#e4e8df] bg-[#f4f7f1] p-4 text-xs leading-6 text-[#415346] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#1A3325]">Seller Registration Terms &amp; Conditions</p>
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="rounded-full border border-[#bfcbbd] bg-white px-3 py-1 text-[11px] font-semibold text-[#1A3325] hover:bg-[#edf1e9]"
              >
                Read Full T&amp;C in Popup
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto rounded-xl border border-[#dce3d6] bg-white p-3.5 text-[11.5px] leading-5 text-[#36493c] space-y-3">
              <div>
                <p className="font-bold text-[#1A3325]">1. REGISTRATION REQUIREMENTS</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Submission of Details:</strong> Sellers must provide all required information accurately and completely during the registration process.</li>
                  <li><strong>One-Time Registration Fee:</strong> Sellers are required to pay a one-time registration fee of ₹300 at the time of registration.</li>
                  <li><strong>Annual Renewal Fee:</strong> Seller IDs must be renewed annually by paying the applicable renewal fee to remain eligible to sell during the following year. The renewal fee for 2027–2028 is ₹50.</li>
                  <li><strong>Validity of Seller ID:</strong> All Seller IDs will remain valid from 1 January to 31 December of each calendar year. Sellers must renew their IDs on or before 31 December to continue selling in the following year (1-month prior email reminder will be sent).</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">2. CATALOGUE LISTING – GUIDELINES</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Original Photographs:</strong> Sellers must upload original, clear photographs of the plants and flowers listed for sale.</li>
                  <li><strong>Item Size:</strong> Sellers must state the accurate size and dimensions of each item to ensure the correct calculation of delivery charges.</li>
                  <li><strong>Shipping Condition:</strong> Sellers must clearly specify in the product description the condition in which the plants will be shipped.</li>
                  <li><strong>Final Selling Price:</strong> Sellers must clearly state the final selling price of each item.</li>
                  <li><strong>Stock Availability:</strong> Sellers must clearly specify the available stock quantity and the relevant size details. Stock information must be kept up to date.</li>
                  <li><strong>Approval:</strong> All product listings are subject to approval before being published in the catalogue.</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">3. PACKAGING &amp; DELIVERY – GUIDELINES</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Order Preparation:</strong> Sellers must prepare the parcel within 5 days of receiving the order.</li>
                  <li><strong>Safe Packaging:</strong> Sellers must ensure that all items are packed safely and securely. A video of the packaging process must be recorded and retained for at least 1 month as evidence in the event of a dispute.</li>
                  <li><strong>Parcel Measurements &amp; Weight:</strong> After completing the packaging, sellers must take photographs showing all parcel dimensions (Length × Breadth × Height), measure and record the parcel&apos;s weight using a weighing machine, and enter the correct dimensions and weight at the delivery point against the respective order.</li>
                  <li><strong>Shipping Label:</strong> Sellers must attach the generated shipping label to the parcel.</li>
                  <li><strong>Mandatory Stickers:</strong> Sellers must attach both stickers to every parcel: &ldquo;Live Plant – Handle with Care&rdquo; and &ldquo;Unboxing Video Mandatory&rdquo; (soft copies provided by email; sellers must print and keep them ready).</li>
                  <li><strong>No Gifts or Thank-You Cards:</strong> Sellers are strictly instructed not to include any additional gifts or thank-you cards inside parcels.</li>
                  <li><strong>Plant Identification Tag:</strong> Sellers must attach a plant identification tag to each plant so that customers can easily identify the correct plant.</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">4. PAYMENTS, COMMISSION &amp; PENALTIES – TERMS &amp; CONDITIONS</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Platform Commission:</strong> A 15% commission will be deducted from the total order value. The remaining payable amount will be transferred to the seller&apos;s registered bank account.</li>
                  <li><strong>Payment Timeline:</strong> Payments will be processed within 48 hours after successful delivery of the parcel.</li>
                  <li><strong>Packaging Allowance:</strong> Sellers will receive ₹15 per parcel as a packaging allowance to help cover safe packaging costs.</li>
                  <li><strong>Product Pricing:</strong> Sellers must consider their packaging expenses and the 15% platform commission when determining the final selling price of their products.</li>
                  <li><strong>Refund Policy for Incorrect or Damaged Products:</strong> If a customer reports receiving an incorrect product or a dead or damaged plant within 24 hours of delivery, supported by a valid unboxing video, the product value will be refunded to the customer in accordance with the platform&apos;s refund policy, and the seller will not receive payment for the particular plant or order concerned.</li>
                  <li><strong>False or Misrepresented Products:</strong> If a seller supplies a false or misrepresented product and a customer raises a complaint supported by valid evidence, the amount paid for the disputed product will be refunded to the customer and the corresponding amount will be deducted from the seller&apos;s payable balance.</li>
                </ol>
              </div>
              <div className="rounded-lg bg-[#f4f7f1] p-2.5 border border-[#dce3d6]">
                <p className="font-bold text-[#1A3325]">IMPORTANT NOTE</p>
                <p className="mt-1">All sellers are strictly required to read, understand, and comply with all the above-mentioned Terms &amp; Conditions. Failure to follow any of these rules, violation of platform policies, or failure to maintain the required standards may result in the suspension or permanent deactivation of the Seller ID at any time, without any prior notice. Your Aadhaar KYC details are encrypted at rest and accessible only to authorized platform administrators inside a secure verification screen.</p>
              </div>
            </div>
            <label className="flex items-start gap-2.5 pt-1 cursor-pointer text-[#1A3325]">
              <input type="checkbox" required checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#1A3325]" />
              <span>I have read, understood, and agree to abide by all Seller Registration Terms &amp; Conditions above and consent to secure Aadhaar KYC verification. <span className="text-[#a65f2b]">*</span></span>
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

      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#e5e8df] bg-[#fbfaf6] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e5e8df] bg-white px-5 py-4">
              <h3 className="font-serif text-lg font-semibold text-[#1A3325]">Seller Registration Terms &amp; Conditions</h3>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="rounded-full border border-[#dfe4dc] px-3 py-1 text-xs font-semibold text-[#365440] hover:bg-[#f4f6f1]"
              >
                Close
              </button>
            </div>
            <div className="overflow-y-auto p-5 text-xs leading-6 text-[#36493c] space-y-4">
              <div>
                <p className="font-bold text-[#1A3325]">1. REGISTRATION REQUIREMENTS</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Submission of Details:</strong> Sellers must provide all required information accurately and completely during the registration process.</li>
                  <li><strong>One-Time Registration Fee:</strong> Sellers are required to pay a one-time registration fee of ₹300 at the time of registration.</li>
                  <li><strong>Annual Renewal Fee:</strong> Seller IDs must be renewed annually by paying the applicable renewal fee to remain eligible to sell during the following year. The renewal fee for 2027–2028 is ₹50.</li>
                  <li><strong>Validity of Seller ID:</strong> All Seller IDs will remain valid from 1 January to 31 December of each calendar year. Sellers must renew their IDs on or before 31 December to continue selling in the following year.</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">2. CATALOGUE LISTING – GUIDELINES</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Original Photographs:</strong> Sellers must upload original, clear photographs of the plants and flowers listed for sale.</li>
                  <li><strong>Item Size:</strong> Sellers must state the accurate size and dimensions of each item to ensure the correct calculation of delivery charges.</li>
                  <li><strong>Shipping Condition:</strong> Sellers must clearly specify in the product description the condition in which the plants will be shipped.</li>
                  <li><strong>Final Selling Price:</strong> Sellers must clearly state the final selling price of each item.</li>
                  <li><strong>Stock Availability:</strong> Sellers must clearly specify the available stock quantity and the relevant size details. Stock information must be kept up to date.</li>
                  <li><strong>Approval:</strong> All product listings are subject to approval before being published in the catalogue.</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">3. PACKAGING &amp; DELIVERY – GUIDELINES</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Order Preparation:</strong> Sellers must prepare the parcel within 5 days of receiving the order.</li>
                  <li><strong>Safe Packaging:</strong> Sellers must ensure that all items are packed safely and securely. A video of the packaging process must be recorded and retained for at least 1 month as evidence in the event of a dispute.</li>
                  <li><strong>Parcel Measurements &amp; Weight:</strong> After completing the packaging, sellers must take photographs showing all parcel dimensions (Length × Breadth × Height), measure and record the parcel&apos;s weight using a weighing machine, and enter the correct dimensions and weight at the delivery point against the respective order.</li>
                  <li><strong>Shipping Label:</strong> Sellers must attach the generated shipping label to the parcel.</li>
                  <li><strong>Mandatory Stickers:</strong> Sellers must attach the following two stickers to every parcel: &ldquo;Live Plant – Handle with Care&rdquo; and &ldquo;Unboxing Video Mandatory&rdquo;. Soft copies of both stickers will be provided by email. Sellers must print them and keep them ready for use.</li>
                  <li><strong>No Gifts or Thank-You Cards:</strong> Sellers are strictly instructed not to include any additional gifts or thank-you cards inside parcels.</li>
                  <li><strong>Plant Identification Tag:</strong> Sellers must attach a plant identification tag to each plant so that customers can easily identify the correct plant.</li>
                </ol>
              </div>
              <div>
                <p className="font-bold text-[#1A3325]">4. PAYMENTS, COMMISSION &amp; PENALTIES – TERMS &amp; CONDITIONS</p>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  <li><strong>Platform Commission:</strong> A 15% commission will be deducted from the total order value. The remaining payable amount will be transferred to the seller&apos;s registered bank account.</li>
                  <li><strong>Payment Timeline:</strong> Payments will be processed within 48 hours after successful delivery of the parcel.</li>
                  <li><strong>Packaging Allowance:</strong> Sellers will receive ₹15 per parcel as a packaging allowance to help cover safe packaging costs.</li>
                  <li><strong>Product Pricing:</strong> Sellers must consider their packaging expenses and the 15% platform commission when determining the final selling price of their products.</li>
                  <li><strong>Refund Policy for Incorrect or Damaged Products:</strong> If a customer reports receiving an incorrect product or a dead or damaged plant within 24 hours of delivery, supported by a valid unboxing video, the product value will be refunded to the customer in accordance with the platform&apos;s refund policy, and the seller will not receive payment for the particular plant or order concerned.</li>
                  <li><strong>False or Misrepresented Products:</strong> If a seller supplies a false or misrepresented product and a customer raises a complaint supported by valid evidence, the amount paid for the disputed product will be refunded to the customer. The corresponding amount will be deducted from the seller&apos;s payable balance.</li>
                </ol>
              </div>
              <div className="rounded-xl border border-[#dce3d6] bg-white p-3.5">
                <p className="font-bold text-[#1A3325]">IMPORTANT NOTE</p>
                <p className="mt-1">All sellers are strictly required to read, understand, and comply with all the above-mentioned Terms &amp; Conditions. Failure to follow any of these rules, violation of platform policies, or failure to maintain the required standards may result in the suspension or permanent deactivation of the Seller ID at any time, without any prior notice. The platform management reserves the right to take appropriate action whenever necessary. By registering as a seller, you acknowledge that you have read, understood, and agree to abide by all the above Terms &amp; Conditions.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#e5e8df] bg-white px-5 py-3">
              <button
                type="button"
                onClick={() => { setTermsAccepted(true); setShowTermsModal(false) }}
                className="rounded-full bg-[#1A3325] px-5 py-2 text-xs font-semibold text-white hover:bg-[#294735]"
              >
                I Agree &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

      <dialog ref={confirmationRef} onClose={() => setApplicationReceived(false)} aria-labelledby="application-success-heading" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] border border-[#e5e8df] bg-[#fbfaf6] p-0 text-[#1A3325] shadow-2xl backdrop:bg-[#0f291e]/65">
        <div className="p-6 text-center sm:p-8">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#e8efe6] text-[#365440]"><CheckCircle2 className="size-7" aria-hidden="true" /></span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a65f2b]">Application submitted</p>
          <h3 id="application-success-heading" className="mt-2 font-serif text-2xl font-semibold">Thank you{applicantName ? `, ${applicantName.split(' ')[0]}` : ''}.</h3>
          <p className="mt-3 text-sm leading-6 text-[#68786b]">Your grower application and KYC details have been submitted securely. Our nursery team will review them and email your Seller ID &amp; portal login once approved.</p>
          <a href="https://wa.me/919476433880?text=Hello%2C%20I%27d%20like%20to%20apply%20to%20join%20as%20a%20grower." target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1A3325] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#294735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3325]">Continue on WhatsApp <Sprout className="size-4" aria-hidden="true" /></a>
          <button type="button" onClick={closeConfirmation} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[#dfe4dc] bg-white px-5 text-sm font-semibold text-[#365440] transition-colors hover:bg-[#f4f6f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3325]">Back to the page</button>
        </div>
      </dialog>
    </div>
  )
}
