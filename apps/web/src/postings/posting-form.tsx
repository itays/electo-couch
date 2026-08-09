import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Input,
  Label,
  Textarea,
} from '@electo-couch/ui'

import { useLocale } from '#/i18n/locale-provider'

import type { Location } from '@electo-couch/types'

export type PostingFormAnswers =
  | {
      kind: 'offer'
      locationSlug: string
      whenNote: string
      sleeps: number
      petsAllowed: boolean
      smokingAllowed: boolean
      accessible: boolean
      hostingPreference: 'anyone' | 'women-only' | 'men-only'
    }
  | {
      kind: 'request'
      locationSlug: string
      whenNote: string
      partySize: number
    }

type PostingFormProps = {
  locations: Location[]
  onSubmit: (posting: PostingFormAnswers) => void
  pending: boolean
  failed: boolean
}

type LocationOption = {
  value: string
  label: string
  secondaryLabel: string
  searchText: string
}

export function PostingForm({
  locations,
  onSubmit,
  pending,
  failed,
}: PostingFormProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const id = useId()
  const [kind, setKind] = useState<'offer' | 'request'>('offer')
  const [locationSlug, setLocationSlug] = useState('')
  const [whenNote, setWhenNote] = useState('')
  const [sleeps, setSleeps] = useState('1')
  const [petsAllowed, setPetsAllowed] = useState(false)
  const [smokingAllowed, setSmokingAllowed] = useState(false)
  const [accessible, setAccessible] = useState(false)
  const [hostingPreference, setHostingPreference] = useState<
    'anyone' | 'women-only' | 'men-only'
  >('anyone')
  const [partySize, setPartySize] = useState('1')
  const locationOptions = useMemo<LocationOption[]>(
    () =>
      locations.map((location) => ({
        value: location.slug,
        label: locale === 'he' ? location.nameHe : location.nameEn,
        secondaryLabel: locale === 'he' ? location.nameEn : location.nameHe,
        searchText: [
          location.nameHe,
          location.nameEn,
          ...location.searchAliases,
        ]
          .join(' ')
          .toLocaleLowerCase(),
      })),
    [locale, locations],
  )
  const selectedLocation =
    locationOptions.find((option) => option.value === locationSlug) ?? null

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (kind === 'offer') {
      onSubmit({
        kind,
        locationSlug,
        whenNote,
        sleeps: Number(sleeps),
        petsAllowed,
        smokingAllowed,
        accessible,
        hostingPreference,
      })
      return
    }

    onSubmit({ kind, locationSlug, whenNote, partySize: Number(partySize) })
  }

  return (
    <form className="flex flex-col gap-7" onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending}>
        <legend className="sr-only">{t('post.kind.label')}</legend>
        <div className="grid grid-cols-2 rounded-lg bg-muted p-1">
          <KindOption
            id={`${id}-offer`}
            checked={kind === 'offer'}
            onChange={() => setKind('offer')}
          >
            {t('post.kind.offer')}
          </KindOption>
          <KindOption
            id={`${id}-request`}
            checked={kind === 'request'}
            onChange={() => setKind('request')}
          >
            {t('post.kind.request')}
          </KindOption>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-location`}>{t('post.location.label')}</Label>
        <Combobox
          items={locationOptions}
          value={selectedLocation}
          onValueChange={(option: LocationOption | null) =>
            setLocationSlug(option?.value ?? '')
          }
          filter={(option: LocationOption, query: string) =>
            option.searchText.includes(query.trim().toLocaleLowerCase())
          }
          disabled={pending}
          required
          name="locationSlug"
        >
          <ComboboxInput
            id={`${id}-location`}
            placeholder={t('post.location.placeholder')}
            showClear
            disabled={pending}
          />
          <ComboboxContent>
            <ComboboxEmpty>{t('post.location.empty')}</ComboboxEmpty>
            <ComboboxList>
              {(option: LocationOption) => (
                <ComboboxItem key={option.value} value={option}>
                  <span>{option.label}</span>
                  <span className="text-muted-foreground" dir="auto">
                    {option.secondaryLabel}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-when`}>{t('post.when.label')}</Label>
        <p id={`${id}-when-hint`} className="text-sm text-muted-foreground">
          {t('post.when.hint')}
        </p>
        <Textarea
          id={`${id}-when`}
          name="whenNote"
          value={whenNote}
          onChange={(event) => setWhenNote(event.currentTarget.value)}
          placeholder={t('post.when.placeholder')}
          aria-describedby={`${id}-when-hint`}
          dir="auto"
          required
          disabled={pending}
        />
      </div>

      {kind === 'offer' ? (
        <fieldset className="flex flex-col gap-5" disabled={pending}>
          <legend className="text-base font-semibold">
            {t('post.offer.details')}
          </legend>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-sleeps`}>{t('post.offer.sleeps')}</Label>
            <Input
              id={`${id}-sleeps`}
              name="sleeps"
              type="number"
              inputMode="numeric"
              min={1}
              required
              value={sleeps}
              onChange={(event) => setSleeps(event.currentTarget.value)}
              disabled={pending}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <BooleanField
              id={`${id}-pets`}
              name="petsAllowed"
              checked={petsAllowed}
              onCheckedChange={setPetsAllowed}
              label={t('post.offer.petsAllowed')}
            />
            <BooleanField
              id={`${id}-smoking`}
              name="smokingAllowed"
              checked={smokingAllowed}
              onCheckedChange={setSmokingAllowed}
              label={t('post.offer.smokingAllowed')}
            />
            <BooleanField
              id={`${id}-accessible`}
              name="accessible"
              checked={accessible}
              onCheckedChange={setAccessible}
              label={t('post.offer.accessible')}
            />
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-medium">
              {t('post.offer.hostingPreference.label')}
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {(['anyone', 'women-only', 'men-only'] as const).map((value) => (
                <PreferenceOption
                  key={value}
                  id={`${id}-${value}`}
                  value={value}
                  checked={hostingPreference === value}
                  onChange={() => setHostingPreference(value)}
                  label={t(`post.offer.hostingPreference.${value}`)}
                />
              ))}
            </div>
          </fieldset>
        </fieldset>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-party-size`}>
            {t('post.request.partySize')}
          </Label>
          <Input
            id={`${id}-party-size`}
            name="partySize"
            type="number"
            inputMode="numeric"
            min={1}
            required
            value={partySize}
            onChange={(event) => setPartySize(event.currentTarget.value)}
            disabled={pending}
          />
        </div>
      )}

      {failed ? <p role="alert">{t('post.failed')}</p> : null}

      <Button type="submit" disabled={pending} className="min-h-12">
        {t('post.publish')}
      </Button>
    </form>
  )
}

function KindOption({
  id,
  checked,
  onChange,
  children,
}: {
  id: string
  checked: boolean
  onChange: () => void
  children: string
}) {
  return (
    <div>
      <input
        className="peer sr-only"
        id={id}
        name="posting-kind"
        type="radio"
        checked={checked}
        onChange={onChange}
      />
      <Label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-center justify-center rounded-md px-3 text-center font-medium peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-checked:bg-background peer-checked:shadow-sm"
      >
        {children}
      </Label>
    </div>
  )
}

function BooleanField({
  id,
  name,
  checked,
  onCheckedChange,
  label,
}: {
  id: string
  name: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
}) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-md border p-3">
      <Checkbox
        id={id}
        name={name}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
      />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}

function PreferenceOption({
  id,
  value,
  checked,
  onChange,
  label,
}: {
  id: string
  value: string
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-md border p-3">
      <input
        id={id}
        name="hostingPreference"
        type="radio"
        value={value}
        checked={checked}
        onChange={onChange}
      />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}
