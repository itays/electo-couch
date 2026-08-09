import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'

import { usePostingFlow } from './use-posting-flow'

test('opens the Post form after an Authenticated visitor verifies', () => {
  const { result } = renderHook(() => usePostingFlow(false))

  act(() => result.current.attempt())
  expect(result.current.open).toBe(false)
  expect(result.current.verification.verifying).toBe(true)

  act(() => result.current.verification.release())
  expect(result.current.open).toBe(true)
  expect(result.current.verification.verifying).toBe(false)

  act(() => result.current.close())
  expect(result.current.open).toBe(false)
})
