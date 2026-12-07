import { useState, useCallback } from 'react'

import { API_URL } from '../config/api'
const SUBSCRIPTION_URL = `${API_URL}?action=subscription`
const TRIAL_STATUS_URL = `${API_URL}?action=trial-status`

export default function useSubscription() {
  const [subscriptionChecked, setSubscriptionChecked] = useState(false)
  const [hasSubscriptionAccess, setHasSubscriptionAccess] = useState(false)
  const [subscription, setSubscription] = useState(null)
  const [hasSubscription, setHasSubscription] = useState(false)
  const [trialExpired, setTrialExpired] = useState(false)

  const checkSubscription = useCallback(async (user) => {
    console.log('[ACCESS] Checking access for user:', user)

    // Resetear el estado al comenzar una nueva comprobación.
    setTrialExpired(false)

    if (user?.role === 'admin') {
      console.log('[ACCESS] Admin access granted')

      setHasSubscriptionAccess(true)
      setHasSubscription(true)
      setSubscription(null)
      setTrialExpired(false)
      setSubscriptionChecked(true)

      return true
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      console.error('[ACCESS] No access token found')

      setHasSubscriptionAccess(false)
      setHasSubscription(false)
      setSubscription(null)
      setTrialExpired(false)
      setSubscriptionChecked(true)

      return false
    }

    setSubscriptionChecked(false)

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    }

    try {
      // 1. Comprobar primero la suscripción de pago.
      const subscriptionResponse = await fetch(SUBSCRIPTION_URL, {
        method: 'GET',
        headers,
        cache: 'no-store',
      })

      const subscriptionResult = await subscriptionResponse.json()

      console.log('[ACCESS] Subscription response:', subscriptionResult)

      const currentSubscription = subscriptionResult.subscription ?? null

      const paymentPending =
        currentSubscription?.status === 'past_due' ||
        currentSubscription?.status === 'unpaid'

      // Una factura pendiente no debe ser sustituida por el trial.
      if (paymentPending) {
        console.log('[ACCESS] Payment is pending')

        setHasSubscriptionAccess(false)
        setHasSubscription(true)
        setSubscription(currentSubscription)
        setTrialExpired(false)
        setSubscriptionChecked(true)

        return false
      }

      const hasPaidAccess =
        subscriptionResponse.ok &&
        subscriptionResult.success === true &&
        subscriptionResult.has_access === true

      if (hasPaidAccess) {
        console.log('[ACCESS] Paid subscription access granted')

        setHasSubscriptionAccess(true)
        setHasSubscription(true)
        setSubscription(currentSubscription)
        setTrialExpired(false)
        setSubscriptionChecked(true)

        return true
      }

      // 2. Si no hay acceso de pago, comprobar la prueba gratuita.
      const trialResponse = await fetch(TRIAL_STATUS_URL, {
        method: 'GET',
        headers,
        cache: 'no-store',
      })

      const trialResult = await trialResponse.json()

      console.log('[ACCESS] Trial response:', trialResult)

      const isTrialExpired =
        trialResult.success === true && trialResult.trial?.status === 'expired'

      const hasActiveTrial =
        trialResponse.ok &&
        trialResult.success === true &&
        trialResult.trial_active === true &&
        trialResult.trial?.status === 'active'

      if (hasActiveTrial) {
        console.log(
          '[ACCESS] Trial access granted. Days remaining:',
          trialResult.days_remaining
        )

        const trialSubscription = {
          ...trialResult.trial,
          type: 'trial',
          days_remaining: trialResult.days_remaining,
        }

        setHasSubscriptionAccess(true)
        setHasSubscription(true)
        setSubscription(trialSubscription)
        setTrialExpired(false)
        setSubscriptionChecked(true)

        return true
      }

      // 3. La prueba existe, pero ya venció.
      if (isTrialExpired) {
        console.log('[ACCESS] Trial expired')

        setHasSubscriptionAccess(false)
        setHasSubscription(false)
        setSubscription(trialResult.trial)
        setTrialExpired(true)
        setSubscriptionChecked(true)

        return false
      }

      // 4. No existe una suscripción activa ni una prueba vigente.
      console.log('[ACCESS] No active subscription or trial')

      setHasSubscriptionAccess(false)
      setHasSubscription(currentSubscription !== null)
      setSubscription(currentSubscription)
      setTrialExpired(false)
      setSubscriptionChecked(true)

      return false
    } catch (error) {
      console.error('[ACCESS] Error checking access:', error)

      setHasSubscriptionAccess(false)
      setHasSubscription(false)
      setSubscription(null)
      setTrialExpired(false)
      setSubscriptionChecked(true)

      return false
    }
  }, [])

  return {
    subscriptionChecked,
    hasSubscriptionAccess,
    hasSubscription,
    subscription,
    trialExpired,
    checkSubscription,
  }
}
