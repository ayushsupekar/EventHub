import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import BrandLogo from './BrandLogo'

describe('BrandLogo', () => {
  it('renders light logo by default with EventHub alt text', () => {
    render(<BrandLogo />)

    const img = screen.getByRole('img', { name: 'EventHub' })
    expect(img).toHaveAttribute('src', '/images/eventhub-logo.png')
    expect(img).toHaveClass('brand-logo')
  })

  it('renders dark variant for dark backgrounds', () => {
    render(<BrandLogo variant="dark" className="custom-logo" />)

    const img = screen.getByRole('img', { name: 'EventHub' })
    expect(img).toHaveAttribute('src', '/images/eventhub-logo-dark.png')
    expect(img).toHaveClass('brand-logo', 'custom-logo')
  })
})
