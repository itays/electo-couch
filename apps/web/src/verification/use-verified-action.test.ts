import { act, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { useVerifiedAction } from './use-verified-action'

/**
 * Lazy verification, as a state machine (spec §6).
 *
 * The rule the spec is specific about is that the phone sheet appears on the
 * *first attempt to post or message* and never before — so what this hook holds
 * is the attempt itself, and the test that matters is that the thing the
 * visitor pressed still happens once they have verified. Being sent back to
 * Browse to press it again is the failure mode.
 */

test('runs the action outright for a Verified visitor', () => {
  const action = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(true))

  act(() => result.current.attempt(action))

  expect(action).toHaveBeenCalledOnce()
  expect(result.current.verifying).toBe(false)
})

// Spec §6: never upfront. Nothing opens the sheet except an attempt.
test('shows nothing until an Authenticated visitor attempts something', () => {
  const { result } = renderHook(() => useVerifiedAction(false))

  expect(result.current.verifying).toBe(false)
})

test('holds the action and opens the sheet for an Authenticated visitor', () => {
  const action = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(false))

  act(() => result.current.attempt(action))

  expect(action).not.toHaveBeenCalled()
  expect(result.current.verifying).toBe(true)
})

test('runs the held action once verification succeeds', () => {
  const action = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(false))

  act(() => result.current.attempt(action))
  act(() => result.current.release())

  expect(action).toHaveBeenCalledOnce()
  expect(result.current.verifying).toBe(false)
})

// Backing out is a real answer. The half-finished intent must not survive it,
// or the next thing they press runs something they abandoned minutes ago.
test('drops the held action when the visitor closes the sheet', () => {
  const action = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(false))

  act(() => result.current.attempt(action))
  act(() => result.current.abandon())

  expect(action).not.toHaveBeenCalled()
  expect(result.current.verifying).toBe(false)

  act(() => result.current.release())

  expect(action).not.toHaveBeenCalled()
})

// A second `release` is not hypothetical: verification re-fetches the session
// and invalidates the router, so the sheet's own close can arrive after it.
// Posting the same offer twice because of that would be the visitor's problem,
// not ours to explain.
test('runs a held action once, however many times it is released', () => {
  const action = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(false))

  act(() => result.current.attempt(action))
  act(() => result.current.release())
  act(() => result.current.release())

  expect(action).toHaveBeenCalledOnce()
})

// The action a visitor is holding is whichever one they pressed last — pressing
// Post and then Message should leave the second waiting, not the first.
test('holds the latest attempt when a second is made', () => {
  const first = vi.fn()
  const second = vi.fn()
  const { result } = renderHook(() => useVerifiedAction(false))

  act(() => result.current.attempt(first))
  act(() => result.current.attempt(second))
  act(() => result.current.release())

  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
})
