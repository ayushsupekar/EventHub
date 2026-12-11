import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('EventHub foundation', () => {
  it('renders the product identity', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Discover. Book. Experience.' }),
    ).toBeInTheDocument()
  })
})
