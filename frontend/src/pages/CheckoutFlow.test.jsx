import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import CheckoutPage from './CheckoutPage'
import PaymentFailurePage from './PaymentFailurePage'
import PaymentSuccessPage from './PaymentSuccessPage'

vi.mock('../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}))

const sampleEvent = {
  id: 42,
  name: 'Arijit Singh Live',
  category: 'concert',
  venue: 'DY Patil Stadium',
  city: 'Mumbai',
  date_time: '2027-01-25T18:00:00+05:30',
  ticket_price: '499.00',
  seats_available: 100,
  poster_url: 'https://example.com/poster.jpg',
}

function renderCheckoutFlow(
  initialEntry = {
    pathname: '/checkout',
    state: { event: sampleEvent, tickets: 2 },
  },
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<div>Home Page</div>} />
        <Route path="/events" element={<div>Events Page</div>} />
        <Route path="/events/:id" element={<div>Event Details Page</div>} />
        <Route path="/bookings" element={<div>My Bookings Page</div>} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/payment/success" element={<PaymentSuccessPage />} />
        <Route path="/payment/failure" element={<PaymentFailurePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Checkout flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders checkout header, progress, order summary, and UPI expanded by default', () => {
    renderCheckoutFlow()

    expect(
      screen.getByRole('button', { name: /back to event/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('Demo Checkout')).toBeInTheDocument()
    expect(screen.getByText('Tickets')).toBeInTheDocument()
    expect(screen.getByText('Payment')).toBeInTheDocument()
    expect(screen.getByText('Confirmation')).toBeInTheDocument()

    expect(screen.getByText('Arijit Singh Live')).toBeInTheDocument()
    expect(screen.getByText(/DY Patil Stadium, Mumbai/)).toBeInTheDocument()
    expect(screen.getByText('Price per ticket')).toBeInTheDocument()
    expect(screen.getByText('₹499')).toBeInTheDocument()
    expect(screen.getByText('Subtotal')).toBeInTheDocument()
    expect(screen.getAllByText('₹998')).toHaveLength(2)
    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /pay ₹998/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Demo payment — No real money will be deducted.'),
    ).toBeInTheDocument()

    expect(screen.getByDisplayValue('demo@upi')).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: /upi/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(
      screen.getByRole('button', { name: /credit card/i }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('switches payment accordions and preserves backend payment_method values', async () => {
    const user = userEvent.setup()
    renderCheckoutFlow()

    await user.click(screen.getByRole('button', { name: /credit card/i }))
    expect(
      screen.getByRole('button', { name: /credit card/i }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /upi/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.getByText('Demo credit card')).toBeInTheDocument()
    expect(screen.getByDisplayValue('4111 1111 1111 1111')).toHaveAttribute(
      'readonly',
    )

    await user.click(screen.getByRole('button', { name: /debit card/i }))
    expect(screen.getByText('Demo debit card')).toBeInTheDocument()
    expect(screen.getByDisplayValue('5200 8282 8282 8210')).toHaveAttribute(
      'readonly',
    )

    await user.click(screen.getByRole('button', { name: /net banking/i }))
    await user.selectOptions(screen.getByLabelText(/select your bank/i), 'SBI')
    expect(screen.getByLabelText(/select your bank/i)).toHaveValue('SBI')

    await user.click(screen.getByRole('button', { name: /wallets/i }))
    await user.click(screen.getByRole('button', { name: 'Amazon Pay' }))
    expect(screen.getByText(/Demo wallet \(Amazon Pay\)/)).toBeInTheDocument()
  })

  it('shows processing state, prevents duplicate submissions, and renders Booking Confirmed on success', async () => {
    const user = userEvent.setup()
    let resolveRequest
    api.post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve
        }),
    )

    renderCheckoutFlow()

    const payButton = screen.getByRole('button', { name: /pay ₹998/i })
    await user.click(payButton)

    const processingBtn = screen.getByRole('button', {
      name: /processing your payment/i,
    })
    expect(processingBtn).toBeDisabled()
    await user.click(processingBtn)
    expect(api.post).toHaveBeenCalledTimes(1)

    const [url, payload, config] = api.post.mock.calls[0]
    expect(url).toBe('/payments/checkout')
    expect(payload).toEqual({
      event_id: 42,
      tickets: 2,
      payment_method: 'UPI',
      simulation_result: 'SUCCESS',
    })
    expect(config.headers['Idempotency-Key']).toBeTruthy()

    resolveRequest({
      data: {
        transaction_id: 'tx-1234-abcd',
        payment_status: 'SUCCESS',
        payment_method: 'UPI',
        amount: '998.00',
        currency: 'INR',
        booking: { id: 77, tickets: 2, status: 'CONFIRMED' },
      },
    })

    expect(
      await screen.findByRole('heading', { name: 'Booking Confirmed' }),
    ).toBeInTheDocument()
    expect(screen.getByText('#77')).toBeInTheDocument()
    expect(screen.getByText('tx-1234-abcd')).toBeInTheDocument()
    expect(screen.getByText('UPI')).toBeInTheDocument()
    expect(screen.getByText('₹998.00')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'View My Bookings' }),
    ).toHaveAttribute('href', '/bookings')
    expect(
      screen.getByRole('link', { name: 'Continue Exploring' }),
    ).toHaveAttribute('href', '/')
  })

  it('supports collapsed Demo Payment Settings failure simulation and retry from failure page', async () => {
    const user = userEvent.setup()
    api.post.mockRejectedValueOnce({
      response: {
        data: {
          error: {
            code: 'PAYMENT_FAILED',
            message: 'Mock payment failed; no booking was created.',
          },
        },
      },
    })

    renderCheckoutFlow()

    const settingsBtn = screen.getByRole('button', {
      name: /demo payment settings/i,
    })
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()

    await user.click(settingsBtn)
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'true')
    await user.click(screen.getByRole('radio', { name: /failed payment/i }))

    await user.click(screen.getByRole('button', { name: /pay ₹998/i }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/payments/checkout',
        {
          event_id: 42,
          tickets: 2,
          payment_method: 'UPI',
          simulation_result: 'FAILED',
        },
        expect.any(Object),
      )
    })

    expect(
      await screen.findByRole('heading', { name: 'Payment Unsuccessful' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Mock payment failed; no booking was created.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/no seats were deducted/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(
      await screen.findByRole('heading', { name: 'Choose Payment Method' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /pay ₹998/i }),
    ).toBeInTheDocument()
  })

  it('navigates back to event details cleanly without submitting payment', async () => {
    const user = userEvent.setup()
    renderCheckoutFlow()

    await user.click(screen.getByRole('button', { name: /back to event/i }))
    expect(await screen.findByText('Event Details Page')).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('redirects safely to home if checkout state is missing after direct load or reload', async () => {
    renderCheckoutFlow({ pathname: '/checkout' })
    expect(await screen.findByText('Home Page')).toBeInTheDocument()
  })

  it('preserves selected seats across failure retry and uses a new idempotency key', async () => {
    const user = userEvent.setup()
    api.post
      .mockRejectedValueOnce({
        response: {
          data: {
            error: {
              code: 'PAYMENT_FAILED',
              message: 'Mock payment failed; no booking was created.',
            },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          transaction_id: 'tx-retry-9999',
          payment_status: 'SUCCESS',
          payment_method: 'UPI',
          amount: '998.00',
          currency: 'INR',
          booking: {
            id: 88,
            tickets: 2,
            seat_numbers: ['A1', 'A2'],
            status: 'CONFIRMED',
          },
        },
      })

    renderCheckoutFlow({
      pathname: '/checkout',
      state: { event: sampleEvent, tickets: 2, selectedSeats: ['A1', 'A2'] },
    })

    expect(screen.getByText(/Seats: A1, A2/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /pay ₹998/i }))
    expect(
      await screen.findByRole('heading', { name: 'Payment Unsuccessful' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText(/Seats: A1, A2/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /pay ₹998/i }))
    expect(
      await screen.findByRole('heading', { name: 'Booking Confirmed' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Seats: A1, A2/)).toBeInTheDocument()

    const firstKey = api.post.mock.calls[0][2].headers['Idempotency-Key']
    const secondKey = api.post.mock.calls[1][2].headers['Idempotency-Key']
    expect(firstKey).toBeTruthy()
    expect(secondKey).toBeTruthy()
    expect(secondKey).not.toBe(firstKey)
    expect(api.post.mock.calls[1][1].seat_numbers).toEqual(['A1', 'A2'])
  })

  it.each([
    { label: /credit card/i, method: 'CREDIT_CARD' },
    { label: /debit card/i, method: 'DEBIT_CARD' },
    { label: /net banking/i, method: 'NET_BANKING' },
    { label: /wallets/i, method: 'WALLET' },
  ])(
    'submits $method payment method and navigates to Booking Confirmed on success',
    async ({ label, method }) => {
      const user = userEvent.setup()
      api.post.mockResolvedValueOnce({
        data: {
          transaction_id: `tx-${method}`,
          payment_status: 'SUCCESS',
          payment_method: method,
          amount: '998.00',
          currency: 'INR',
          booking: { id: 91, tickets: 2, status: 'CONFIRMED' },
        },
      })

      renderCheckoutFlow()

      await user.click(screen.getByRole('button', { name: label }))
      await user.click(screen.getByRole('button', { name: /pay ₹998/i }))

      expect(
        await screen.findByRole('heading', { name: 'Booking Confirmed' }),
      ).toBeInTheDocument()
      expect(screen.getByText(`tx-${method}`)).toBeInTheDocument()
      expect(api.post.mock.calls[0][1].payment_method).toBe(method)
      expect(api.post.mock.calls[0][1].simulation_result).toBe('SUCCESS')
    },
  )

  it('shows server connectivity error message when request fails without a response', async () => {
    const user = userEvent.setup()
    api.post.mockRejectedValueOnce(new Error('Network Error'))

    renderCheckoutFlow()

    await user.click(screen.getByRole('button', { name: /pay ₹998/i }))

    expect(
      await screen.findByRole('heading', { name: 'Payment Unsuccessful' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Unable to reach the payment server. Please try again.',
      ),
    ).toBeInTheDocument()
  })
})
