export default function BrandLogo({ variant = 'light', className = '' }) {
  const src =
    variant === 'dark'
      ? '/images/eventhub-logo-dark.png'
      : '/images/eventhub-logo.png'

  return (
    <img
      src={src}
      alt="EventHub"
      className={['brand-logo', className].filter(Boolean).join(' ')}
    />
  )
}
