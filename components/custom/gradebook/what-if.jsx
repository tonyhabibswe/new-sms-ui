'use client'

import { Fragment } from 'react'
import { CircleCheck, FlaskConical, Loader2, RotateCcw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// 70 -> "70", 62.5 -> "62.5", 54.65 -> "54.65"
export const formatPoints = (value) => String(Number(Number(value).toFixed(2)))

// Statuses whose final grade is replaced by a letter
const STATUS_NAMES = { W: 'Withdrawn', UW: 'Unofficial withdrawal', I: 'Incomplete' }

// With a curve there are two needed answers: for the final grade before the
// curve, then for the curved grade. In the desktop table they sit side by side.
// The heading and the cells share the grid so the two columns line up, and each
// column has room for its widest answer ("Passing already") so the table
// doesn't squeeze them together.
const CURVE_LABELS = ['No curve', 'With curve']
const CURVE_COLUMNS = 'grid grid-cols-[repeat(2,minmax(8.5rem,1fr))] gap-x-4'

/**
 * The dark band above the grades in what-if mode: what it is, how many values
 * are being tried, and the way out.
 */
export function WhatIfBanner({ count, isUpdating, error, onReset, onExit }) {
  return (
    <section
      aria-label="What-if mode"
      className="flex flex-wrap items-center justify-between gap-4 rounded-card-sm bg-foreground px-4 py-3.5 text-background sm:rounded-card sm:px-6 sm:py-4">
      <div className="flex min-w-0 flex-[1_1_320px] items-center gap-3.5">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background/10">
          <FlaskConical className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-6">What-if mode</p>
          <p className="text-sm text-background/80">
            Type any grades to see the results. Nothing here is saved, and the real
            grades stay as they are.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span role="status" className="inline-flex items-center gap-2 text-sm text-background/80">
          {isUpdating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Calculating…
            </>
          ) : error ? (
            error
          ) : (
            `${count} what-if ${count === 1 ? 'value' : 'values'}`
          )}
        </span>
        <Button
          variant="outline"
          onClick={onReset}
          disabled={count === 0}
          className="hidden border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background sm:inline-flex">
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
        <Button
          onClick={onExit}
          className="bg-background text-foreground hover:bg-background/90">
          Exit what-if
        </Button>
      </div>
    </section>
  )
}

/**
 * "saved 49" under a result that the what-if values changed.
 */
export function SavedValue({ children }) {
  return (
    <span className="block font-sans text-xs font-medium text-muted-foreground">
      saved {children}
    </span>
  )
}

/**
 * The heading of the desktop table's needed column. With a curve it also names
 * the two columns under it.
 *
 * @param {string} props.label - The chosen item's name
 * @param {boolean} props.hasCurve - Whether the section's grades are curved
 */
export function NeededHeading({ label, hasCurve }) {
  return (
    <>
      Needed on
      <div className="mt-0.5 text-[13px] font-bold normal-case tracking-normal">{label}</div>
      {hasCurve && (
        <div className={cn(CURVE_COLUMNS, 'mt-1.5 text-[11px] text-faint')}>
          {CURVE_LABELS.map((curveLabel) => (
            <span key={curveLabel}>{curveLabel}</span>
          ))}
        </div>
      )}
    </>
  )
}

/**
 * A student's needed answers: without the curve and with it when the section
 * has a curve, otherwise the one. Null while any of them is on its way.
 */
const neededAnswers = (row, ready, hasCurve) => {
  const answers = hasCurve ? [row.neededWithoutCurve, row.needed] : [row.needed]
  return ready && answers.every(Boolean) ? answers : null
}

/**
 * The lowest grade a student needs on the chosen item to reach their passing
 * mark, as the API worked it out. For the desktop table. With a curve, the
 * answer for the final grade before the curve sits next to the one for the
 * curved grade.
 *
 * @param {Object} props.row - The previewed row, with needed, neededWithoutCurve and passingGrade
 * @param {number} props.maxPoints - The chosen item's max points
 * @param {boolean} props.ready - False while the answer for this item is on its way
 * @param {boolean} props.hasCurve - Whether the section's grades are curved
 */
export function NeededGrade({ row, maxPoints, ready, hasCurve }) {
  if (row.finalGrade === null || row.finalGrade === undefined) {
    return (
      <span className="text-sm text-muted-foreground">
        {STATUS_NAMES[row.letterGrade] ?? '—'}
      </span>
    )
  }

  const answers = neededAnswers(row, ready, hasCurve)
  if (!answers) {
    return (
      <span className="text-muted-foreground" aria-label="Calculating">
        …
      </span>
    )
  }

  if (!hasCurve) {
    return <NeededAnswer needed={answers[0]} maxPoints={maxPoints} passingGrade={row.passingGrade} />
  }
  return (
    <div className={CURVE_COLUMNS}>
      {answers.map((needed, index) => (
        <div key={CURVE_LABELS[index]} className="whitespace-normal">
          <span className="sr-only">{CURVE_LABELS[index]}: </span>
          <NeededAnswer needed={needed} maxPoints={maxPoints} passingGrade={row.passingGrade} />
        </div>
      ))}
    </div>
  )
}

/**
 * One needed answer in the desktop table: the grade, or that the student
 * passes even with 0, or can't pass even with full marks.
 */
function NeededAnswer({ needed, maxPoints, passingGrade }) {
  const max = formatPoints(maxPoints)
  if (needed.status === 'passing') {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <CircleCheck className="h-4 w-4" aria-hidden="true" />
          Passing already
        </span>
        <span className="block text-xs text-muted-foreground">even with 0</span>
      </>
    )
  }
  if (needed.status === 'cannot') {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-absent">
          <TriangleAlert className="h-4 w-4" aria-hidden="true" />
          Can&apos;t pass
        </span>
        <span className="block text-xs text-muted-foreground">
          {max} / {max} gives {formatPoints(needed.best)}
        </span>
      </>
    )
  }
  return (
    <>
      <span className="block font-display text-base font-bold tabular-nums">
        {formatPoints(needed.value)}{' '}
        <span className="font-sans text-[13px] font-medium text-muted-foreground">
          / {max}
        </span>
      </span>
      <span className="block text-xs text-muted-foreground">
        to reach {formatPoints(passingGrade)}
      </span>
    </>
  )
}

/**
 * The same answers as NeededGrade, for a phone card: one line, or with a curve
 * a line without it and a line with it.
 */
export function NeededGradeLine({ row, maxPoints, ready, hasCurve }) {
  if (row.finalGrade === null || row.finalGrade === undefined) {
    return (
      <span className="text-xs text-muted-foreground">
        {STATUS_NAMES[row.letterGrade] ?? '—'}
      </span>
    )
  }

  const answers = neededAnswers(row, ready, hasCurve)
  if (!answers) {
    return <span className="text-xs text-muted-foreground">Working out the needed grade…</span>
  }

  if (!hasCurve) {
    return (
      <NeededAnswerLine needed={answers[0]} maxPoints={maxPoints} passingGrade={row.passingGrade} />
    )
  }
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-x-2 gap-y-1">
      {answers.map((needed, index) => (
        <Fragment key={CURVE_LABELS[index]}>
          <span className="text-xs text-muted-foreground">{CURVE_LABELS[index]}</span>
          <NeededAnswerLine needed={needed} maxPoints={maxPoints} passingGrade={row.passingGrade} />
        </Fragment>
      ))}
    </div>
  )
}

/**
 * One needed answer as a line for a phone card.
 */
function NeededAnswerLine({ needed, maxPoints, passingGrade }) {
  const max = formatPoints(maxPoints)
  if (needed.status === 'passing') {
    return (
      <span className="inline-flex items-start gap-1 text-xs font-semibold text-primary">
        <CircleCheck className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Passing already, <span className="whitespace-nowrap">even with 0</span>
        </span>
      </span>
    )
  }
  if (needed.status === 'cannot') {
    return (
      <span className="inline-flex items-start gap-1 text-xs font-semibold text-absent">
        <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Can&apos;t pass:{' '}
          <span className="whitespace-nowrap">
            {max} / {max} gives {formatPoints(needed.best)}
          </span>
        </span>
      </span>
    )
  }
  return (
    <span className="text-xs text-foreground">
      Needs <strong>{formatPoints(needed.value)}</strong> to reach{' '}
      {formatPoints(passingGrade)}
    </span>
  )
}
