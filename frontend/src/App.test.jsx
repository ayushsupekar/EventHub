import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('EventHub application', () => {
  it('renders authentication entry point', async () => {
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Your city. Your events.' }),
    ).toBeInTheDocument()
  })
})
