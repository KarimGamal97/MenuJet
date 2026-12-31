import instapayLogo from '~/assets/instapay-logo.png'
import { isBuiltinDemoSlug } from '~/utils/demoMenus'
import { resolveInstapayAccount } from '~/utils/helpers'
import {
  normalizeDigits,
  validateCustomerName,
  validateCustomerPhone,
  validateDeliveryAddress,
} from '~/utils/orderValidation'

const ORDER_COOLDOWN_MS = 90_000
const CUSTOMER_INFO_KEY = 'menujet_customer_info'
const MAX_SAVED_ADDRESSES = 3

interface SavedCustomerStorage {
  name?: string
  phone?: string
  addressDetail?: string
  savedAddresses?: string[]
}

interface SavedCheckoutPrefs {
  method?: string
  areaName?: string
  paymentMethod?: string
}

interface CheckoutProps {
  whatsappNumber: string
  restaurantUserId: string
  restaurantSlug: string
  businessType?: string
  deliveryAreas: Array<{ name: string; price: number }>
  tableNumberEnabled: boolean
  queueNumberEnabled: boolean
  phoneNumberEnabled: boolean
  paymentMethodsAllowed: string
  vodafoneCashNumber: string
  instapayAccount: string
}

export function useCartCheckout(props: CheckoutProps, onClose: () => void) {
  const { t, locale } = useI18n()
  const { label: modeLabel } = useBusinessMode(() => props.businessType)
  const {
    cart,
    increaseQty,
    decreaseQty,
    totalPrice,
    clearCart,
    editingOrder,
    cancelEditingOrder,
    cartOfferState,
  } = useCart()
  const { addOrder, updateHistoryOrder } = useOrderHistory()
  const { $toast } = useNuxtApp()
  const client = useSupabaseClient()
  const route = useRoute()

  const showCashierModal = ref(false)
  const showWhatsappCheckout = ref(false)
  const showCashierCheckout = ref(false)
  const isSubmitting = ref(false)
  const orderNumber = ref('')
  const cashierPhone = ref('')
  const tableNumber = ref('')
  const queueNumber = ref('')
  const selectedDeliveryArea = ref<{ name: string; price: number } | null>(null)
  const savedAddresses = ref<string[]>([])
  const hasPersistedCustomerData = ref(false)
  const isHydrated = ref(false)

  const customerForm = ref({
    name: '',
    phone: '',
    method: 'استلام من المحل',
    addressDetail: '',
    paymentMethod: 'cash',
  })

  const errors = ref<Record<string, string>>({
    name: '',
    phone: '',
    cashierPhone: '',
    tableNumber: '',
    queueNumber: '',
    deliveryArea: '',
    addressDetail: '',
  })

  const handleCloseCart = () => {
    cancelEditingOrder()
    onClose()
  }

  const availablePaymentMethods = computed(() => {
    if (props.paymentMethodsAllowed === 'none') return []
    const electronicList: Array<{
      id: string
      name: string
      logo: string
      value: string
      directUrl?: string
      label: string
      instruction: string
    }> = []

    if (['all', 'vodafone_cash'].includes(props.paymentMethodsAllowed)) {
      electronicList.push({
        id: 'vodafone_cash',
        name: t('cart.vodafone_cash'),
        logo: '',
        value: props.vodafoneCashNumber,
        label: t('admin.mobile_wallet_carriers'),
        instruction: t('cart.payment_instruction_vodafone'),
      })
    }

    if (['all', 'instapay'].includes(props.paymentMethodsAllowed)) {
      const instapayInfo = resolveInstapayAccount(props.instapayAccount)
      electronicList.push({
        id: 'instapay',
        name: t('cart.instapay'),
        logo: instapayLogo,
        value: instapayInfo.displayValue,
        directUrl: instapayInfo.directUrl,
        label: t('admin.instapay_account_label'),
        instruction: t('cart.payment_instruction_instapay'),
      })
    }

    if (electronicList.length === 0) return []

    return [
      {
        id: 'cash',
        name: t('cart.cash_on_delivery'),
        logo: '',
        value: '',
        directUrl: '',
        label: '',
        instruction: t('cart.cash_hint'),
      },
      ...electronicList,
    ]
  })

  const selectedPaymentMethodDetails = computed(() => {
    if (!availablePaymentMethods.value.length) return null
    return (
      availablePaymentMethods.value.find(
        (m) => m.id === customerForm.value.paymentMethod
      ) || availablePaymentMethods.value[0] || null
    )
  })

  watch(
    availablePaymentMethods,
    (methods) => {
      if (methods.length > 0) {
        if (!methods.some((m) => m.id === customerForm.value.paymentMethod)) {
          customerForm.value.paymentMethod = methods[0]!.id
        }
      } else {
        customerForm.value.paymentMethod = ''
      }
    },
    { immediate: true }
  )

  const validatePhone = (raw: string): string => {
    const errKey = validateCustomerPhone(raw)
    return errKey ? t(errKey) : ''
  }

  const getOrderCooldownKey = () => {
    const slug = props.restaurantSlug || String(route.params.slug || 'default')
    return `menujet_last_order_${slug}`
  }

  const getCooldownRemainingSeconds = (): number => {
    if (typeof window === 'undefined') return 0
    try {
      const raw = window.localStorage.getItem(getOrderCooldownKey())
      if (!raw) return 0
      const elapsed = Date.now() - Number(raw)
      if (Number.isNaN(elapsed) || elapsed >= ORDER_COOLDOWN_MS) return 0
      return Math.ceil((ORDER_COOLDOWN_MS - elapsed) / 1000)
    } catch {
      return 0
    }
  }

  const recordOrderTimestamp = () => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(getOrderCooldownKey(), String(Date.now()))
    } catch {}
  }

  const getCheckoutPrefsKey = () => {
    const slug = props.restaurantSlug || String(route.params.slug || 'default')
    return `menujet_checkout_prefs_${slug}`
  }

  const normalizeSavedAddresses = (list: unknown): string[] => {
    if (!Array.isArray(list)) return []
    const seen = new Set<string>()
    const result: string[] = []
    for (const item of list) {
      const cleaned = String(item || '').trim().replace(/\s+/g, ' ')
      if (!cleaned) continue
      const key = cleaned.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      result.push(cleaned)
      if (result.length >= MAX_SAVED_ADDRESSES) break
    }
    return result
  }

  const saveCheckoutPrefs = () => {
    if (typeof window === 'undefined' || !isHydrated.value) return
    try {
      const prefs: SavedCheckoutPrefs = {
        method: customerForm.value.method,
        areaName:
          customerForm.value.method === 'توصيل'
            ? selectedDeliveryArea.value?.name || ''
            : '',
        paymentMethod: customerForm.value.paymentMethod || '',
      }
      window.localStorage.setItem(getCheckoutPrefsKey(), JSON.stringify(prefs))
    } catch {}
  }

  const saveCustomerInfo = (
    info: { name?: string; phone?: string; addressDetail?: string },
    options?: { recordAddress?: boolean }
  ) => {
    if (typeof window === 'undefined') return
    try {
      const existing = JSON.parse(
        window.localStorage.getItem(CUSTOMER_INFO_KEY) || '{}'
      ) as SavedCustomerStorage

      const cleanName = info.name?.trim().replace(/\s+/g, ' ') || ''
      const cleanPhone = normalizeDigits(info.phone || '').trim()
      const cleanAddress = info.addressDetail?.trim().replace(/\s+/g, ' ') || ''

      let nextAddresses = normalizeSavedAddresses(
        existing.savedAddresses ?? savedAddresses.value
      )
      if (options?.recordAddress && cleanAddress) {
        nextAddresses = normalizeSavedAddresses([cleanAddress, ...nextAddresses])
        savedAddresses.value = nextAddresses
      }

      const next: SavedCustomerStorage = {
        name: cleanName || existing.name || '',
        phone: cleanPhone || existing.phone || '',
        addressDetail: cleanAddress || existing.addressDetail || '',
        savedAddresses: nextAddresses,
      }

      window.localStorage.setItem(CUSTOMER_INFO_KEY, JSON.stringify(next))
    } catch {}
  }

  const persistCurrentCustomerFields = () => {
    const cleanName = customerForm.value.name.trim().replace(/\s+/g, ' ')
    const cleanPhone = normalizeDigits(customerForm.value.phone || cashierPhone.value).trim()
    const cleanAddress = customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')
    if (cleanName || cleanPhone || cleanAddress) {
      saveCustomerInfo({
        name: cleanName,
        phone: cleanPhone,
        addressDetail: cleanAddress,
      })
    }
    saveCheckoutPrefs()
  }

  const removeSavedAddress = (address: string) => {
    const targetKey = address.trim().replace(/\s+/g, ' ').toLowerCase()
    const nextAddresses = savedAddresses.value.filter(
      (a) => a.trim().replace(/\s+/g, ' ').toLowerCase() !== targetKey
    )
    savedAddresses.value = nextAddresses
    if (typeof window === 'undefined') return
    try {
      const existing = JSON.parse(
        window.localStorage.getItem(CUSTOMER_INFO_KEY) || '{}'
      ) as SavedCustomerStorage
      const next: SavedCustomerStorage = {
        ...existing,
        savedAddresses: nextAddresses,
        addressDetail:
          existing.addressDetail?.trim().replace(/\s+/g, ' ').toLowerCase() === targetKey
            ? nextAddresses[0] || ''
            : existing.addressDetail || '',
      }
      window.localStorage.setItem(CUSTOMER_INFO_KEY, JSON.stringify(next))
      hasPersistedCustomerData.value = Boolean(
        next.name || next.phone || next.addressDetail || nextAddresses.length
      )
    } catch {}
  }

  const clearSavedCustomerInfo = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(CUSTOMER_INFO_KEY)
        window.localStorage.removeItem(getCheckoutPrefsKey())
      } catch {}
    }
    customerForm.value.name = ''
    customerForm.value.phone = ''
    customerForm.value.addressDetail = ''
    customerForm.value.method = 'استلام من المحل'
    cashierPhone.value = ''
    selectedDeliveryArea.value = null
    savedAddresses.value = []
    hasPersistedCustomerData.value = false
    errors.value = {
      ...errors.value,
      name: '',
      phone: '',
      cashierPhone: '',
      deliveryArea: '',
      addressDetail: '',
    }
  }

  const restoreCheckoutPrefs = () => {
    if (typeof window === 'undefined') return
    try {
      const rawPrefs = window.localStorage.getItem(getCheckoutPrefsKey())
      if (!rawPrefs) return
      const prefs = JSON.parse(rawPrefs) as SavedCheckoutPrefs
      if (prefs?.method === 'توصيل' || prefs?.method === 'استلام من المحل') {
        customerForm.value.method = prefs.method
      }
      if (
        prefs?.method === 'توصيل' &&
        prefs?.areaName &&
        !selectedDeliveryArea.value &&
        props.deliveryAreas?.length > 0
      ) {
        const target = prefs.areaName.trim().toLowerCase()
        const matched = props.deliveryAreas.find(
          (a) => a.name.trim().toLowerCase() === target
        )
        if (matched) selectedDeliveryArea.value = matched
      }
      if (
        prefs?.paymentMethod &&
        availablePaymentMethods.value.some((m) => m.id === prefs.paymentMethod)
      ) {
        customerForm.value.paymentMethod = prefs.paymentMethod
      }
    } catch {}
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem(CUSTOMER_INFO_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as SavedCustomerStorage
        const addresses = normalizeSavedAddresses(saved?.savedAddresses)
        if (addresses.length > 0) {
          savedAddresses.value = addresses
        } else if (saved?.addressDetail) {
          savedAddresses.value = normalizeSavedAddresses([saved.addressDetail])
        }

        if (saved?.name && !customerForm.value.name) customerForm.value.name = String(saved.name)
        if (saved?.phone) {
          if (!customerForm.value.phone) customerForm.value.phone = String(saved.phone)
          if (!cashierPhone.value) cashierPhone.value = String(saved.phone)
        }
        if (saved?.addressDetail && !customerForm.value.addressDetail) {
          customerForm.value.addressDetail = String(saved.addressDetail)
        }

        hasPersistedCustomerData.value = Boolean(
          saved?.name ||
            saved?.phone ||
            saved?.addressDetail ||
            savedAddresses.value.length
        )
      }
      restoreCheckoutPrefs()
    } catch {} finally {
      isHydrated.value = true
    }
  })

  watch(
    () => props.deliveryAreas,
    () => {
      if (isHydrated.value) {
        restoreCheckoutPrefs()
      }
    },
    { deep: true }
  )

  watch(
    [
      () => customerForm.value.method,
      () => selectedDeliveryArea.value?.name || '',
      () => customerForm.value.paymentMethod,
    ],
    () => {
      saveCheckoutPrefs()
    }
  )

  const resolveRestaurantAndSession = async () => {
    let restaurantId = props.restaurantUserId
    if (!restaurantId && route.params.slug) {
      const { data: profile } = await client
        .from('profiles')
        .select('user_id')
        .eq('slug', route.params.slug)
        .single()
      if (profile?.user_id) restaurantId = profile.user_id
    }

    let activeSessionId: string | null = null
    if (restaurantId) {
      try {
        const { data: openSession } = await client
          .from('cashier_sessions')
          .select('id')
          .eq('restaurant_id', restaurantId)
          .eq('status', 'open')
          .order('opened_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (openSession?.id) activeSessionId = openSession.id
      } catch (e) {
        console.warn('Could not query active session for order:', e)
      }
    }

    return { restaurantId, activeSessionId }
  }

  const calculateNextOrderNumber = async (restaurantId: string, currentSessionId: string | null) => {
    const { data: profile } = await client
      .from('profiles')
      .select('order_reset_type')
      .eq('user_id', restaurantId)
      .single()

    const resetType = profile?.order_reset_type || 'shift'

    if (resetType === 'shift') {
      if (currentSessionId) {
        const { data: lastOrders } = await client
          .from('orders')
          .select('order_number')
          .eq('user_id', restaurantId)
          .eq('session_id', currentSessionId)
          .order('order_number', { ascending: false })
          .limit(1)
        return (lastOrders?.[0]?.order_number || 0) + 1
      }
      const todayStart = new Date()
      todayStart.setHours(0, 0, 0, 0)
      const { data: lastOrders } = await client
        .from('orders')
        .select('order_number')
        .eq('user_id', restaurantId)
        .gt('created_at', todayStart.toISOString())
        .order('order_number', { ascending: false })
        .limit(1)
      return (lastOrders?.[0]?.order_number || 0) + 1
    }

    const now = new Date()
    let startDate = new Date(0)
    if (resetType === 'daily') {
      startDate = new Date(now.setHours(0, 0, 0, 0))
    } else if (resetType === 'weekly') {
      const day = now.getDay()
      const diff = now.getDate() - day + (day === 0 ? -6 : 1)
      startDate = new Date(now.setDate(diff))
      startDate.setHours(0, 0, 0, 0)
    } else if (resetType === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    const { data: lastOrders } = await client
      .from('orders')
      .select('order_number')
      .eq('user_id', restaurantId)
      .gt('created_at', startDate.toISOString())
      .order('order_number', { ascending: false })
      .limit(1)

    return (lastOrders?.[0]?.order_number || 0) + 1
  }

  const ensureOfferRulesAllowCheckout = (): boolean => {
    if (cartOfferState.value.isCheckoutBlocked) {
      $toast?.error(
        t('cart.exclusive_requires_other_item_toast', {
          categories: cartOfferState.value.missingOtherItemCategories.join('، '),
        })
      )
      return false
    }
    return true
  }

  const openCashierCheckout = () => {
    if (cart.value.length === 0 || isSubmitting.value) return
    if (!ensureOfferRulesAllowCheckout()) return
    errors.value.cashierPhone = ''
    errors.value.tableNumber = ''
    errors.value.queueNumber = ''
    // Keep saved phone on auto-fill; clear only error & table/queue per order
    tableNumber.value = ''
    queueNumber.value = ''

    if (!props.phoneNumberEnabled && !props.tableNumberEnabled && !props.queueNumberEnabled) {
      placeCashierOrder()
      return
    }

    showCashierCheckout.value = true
  }

  const placeCashierOrder = async () => {
    if (cart.value.length === 0 || isSubmitting.value) return
    if (!ensureOfferRulesAllowCheckout()) return

    errors.value.cashierPhone = ''
    errors.value.tableNumber = ''
    errors.value.queueNumber = ''
    let hasError = false

    if (props.phoneNumberEnabled) {
      const phoneErr = validatePhone(cashierPhone.value)
      if (phoneErr) {
        errors.value.cashierPhone = phoneErr
        hasError = true
      }
    }

    if (props.tableNumberEnabled && !tableNumber.value.trim()) {
      errors.value.tableNumber = t('cart.err_table_number_required')
      hasError = true
    }

    if (props.queueNumberEnabled && !queueNumber.value.trim()) {
      errors.value.queueNumber = t('cart.err_queue_number_required')
      hasError = true
    }

    if (hasError) return

    if (!editingOrder.value && !isBuiltinDemoSlug(props.restaurantSlug)) {
      const cooldown = getCooldownRemainingSeconds()
      if (cooldown > 0) {
        $toast?.error(t('cart.err_cooldown', { seconds: cooldown }))
        return
      }
    }

    if (isBuiltinDemoSlug(props.restaurantSlug)) {
      if (cashierPhone.value.trim()) {
        saveCustomerInfo({ phone: normalizeDigits(cashierPhone.value).trim() })
      }
      const demoOrderNum = '101'
      orderNumber.value = demoOrderNum
      addOrder({
        id: demoOrderNum,
        dbId: null,
        restaurantId: props.restaurantUserId || props.restaurantSlug,
        restaurantSlug: props.restaurantSlug,
        items: [...cart.value],
        total: totalPrice.value,
        type: 'cashier',
        status: 'pending',
        time: new Date().toISOString(),
        customer: { phone: cashierPhone.value.trim() },
      })
      showCashierCheckout.value = false
      showCashierModal.value = true
      setTimeout(() => {
        clearCart()
        cancelEditingOrder()
        onClose()
        $toast?.success(t('demo_bar.order_simulated'))
      }, 300)
      return
    }

    isSubmitting.value = true

    try {
      const { restaurantId: finalRestaurantId, activeSessionId } = await resolveRestaurantAndSession()
      if (!finalRestaurantId) {
        $toast?.error(t('cart.order_error'))
        return
      }

      if (editingOrder.value) {
        const orderNum = editingOrder.value.id
        orderNumber.value = orderNum

        const patchData: Record<string, any> = {
          items: cart.value,
          total_price: totalPrice.value,
        }
        if (cashierPhone.value.trim()) {
          patchData.customer_phone = cashierPhone.value.trim()
        }

        let updateQuery = client.from('orders').update(patchData)
        if (editingOrder.value.dbId) {
          updateQuery = updateQuery.eq('id', editingOrder.value.dbId)
        } else {
          const parsedNum = parseInt(editingOrder.value.id, 10)
          updateQuery = updateQuery
            .eq('user_id', finalRestaurantId)
            .eq('order_number', isNaN(parsedNum) ? editingOrder.value.id : parsedNum)
        }

        const { error: updateError } = await updateQuery
        if (updateError) {
          $toast?.error(t('admin.order_updated_failed') || 'Failed to update order')
          throw updateError
        }

        updateHistoryOrder(editingOrder.value.id, {
          items: [...cart.value],
          total: totalPrice.value,
        })

        showCashierCheckout.value = false
        showCashierModal.value = true
        $toast?.success(t('history.edit_success') || 'Order updated')

        setTimeout(() => {
          clearCart()
          cancelEditingOrder()
          onClose()
        }, 300)
        return
      }

      const nextOrderNum = await calculateNextOrderNumber(finalRestaurantId, activeSessionId)

      const { data: order, error: orderError } = await client
        .from('orders')
        .insert({
          user_id: finalRestaurantId,
          session_id: activeSessionId,
          items: cart.value,
          total_price: totalPrice.value,
          status: 'pending',
          payment_method: 'cash',
          customer_phone: normalizeDigits(cashierPhone.value).trim(),
          order_number: nextOrderNum,
          table_number: props.tableNumberEnabled ? tableNumber.value.trim() || null : null,
          queue_number: props.queueNumberEnabled ? queueNumber.value.trim() || null : null,
        })
        .select('id, order_number')
        .single()

      if (orderError) throw orderError

      recordOrderTimestamp()
      if (cashierPhone.value.trim()) {
        saveCustomerInfo({ phone: normalizeDigits(cashierPhone.value).trim() })
      }

      const orderNum = formatOrderNumber(order.order_number || order.id)
      orderNumber.value = orderNum

      addOrder({
        id: orderNum,
        dbId: order.id,
        restaurantId: finalRestaurantId || props.restaurantUserId || '',
        restaurantSlug: props.restaurantSlug || String(route.params.slug || ''),
        items: [...cart.value],
        total: totalPrice.value,
        type: 'cashier',
        status: 'pending',
        time: new Date().toISOString(),
        customer: { phone: cashierPhone.value.trim() },
      })

      showCashierCheckout.value = false
      showCashierModal.value = true

      setTimeout(() => {
        clearCart()
        onClose()
        $toast?.success(t('cart.order_success'))
      }, 300)
    } catch (err) {
      console.error('Detailed Order Error:', err)
      $toast?.error(t('cart.order_error'))
    } finally {
      isSubmitting.value = false
    }
  }

  const openWhatsappCheckout = () => {
    if (!ensureOfferRulesAllowCheckout()) return
    errors.value = { ...errors.value, name: '', phone: '', deliveryArea: '', addressDetail: '' }
    showWhatsappCheckout.value = true
  }

  const whatsappLink = computed(() => {
    const RTL = '\u200F'
    const items = cart.value
      .map((i: any) => {
        const sizeLabel = i.size ? ` (${i.size.replace(/\s*قطعة/g, '').trim()})` : ''
        const qty = Number(i.quantity) || 1
        const lineTotal = Number(i.price) * qty
        const unitNote = qty > 1 ? ` (الواحدة ${i.basePrice || i.price} ${t('currency')})` : ''
        let text = `${RTL}▪ *${i.name}*${sizeLabel}\n${RTL}   الكمية: *${qty}*${unitNote} — *${lineTotal} ${t('currency')}*`
        if (i.selectedExtras?.length) {
          const extrasText = i.selectedExtras
            .map((e: any) => `${e.name} (+${e.price} ${t('currency')})`)
            .join('، ')
          text += `\n${RTL}   ➕ ${t('cart.whatsapp_extras_prefix')}: ${extrasText}`
        }
        if (i.notes) text += `\n${RTL}   ✏️ ملاحظات: ${i.notes}`
        return text
      })
      .join('\n\n')

    const header = editingOrder.value
      ? `*✏️ تعديل طلب رقم #${editingOrder.value.id}*`
      : modeLabel('whatsapp_msg_header')
    const formattedHeader = header.startsWith('*') ? header : `*✨ ${header}*`

    const cleanName = customerForm.value.name.trim().replace(/\s+/g, ' ')
    const cleanPhone = normalizeDigits(customerForm.value.phone).trim()
    const cleanAddress = customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')

    const phoneLine = props.phoneNumberEnabled ? `${RTL}📞 الهاتف: ${cleanPhone || 'غير محدد'}\n` : ''
    let msgText = `${RTL}${formattedHeader}\n\n${RTL}👤 الاسم: ${cleanName || 'غير محدد'}\n${phoneLine}\n${RTL}ℹ️ *${modeLabel('whatsapp_details_title')}*\n${items}\n`

    const baseTotal = totalPrice.value
    const finalTotalText = `${baseTotal} ${t('admin.currency')}`

    if (customerForm.value.method === 'توصيل') {
      const methodText = selectedDeliveryArea.value
        ? `${modeLabel('delivery')} (${selectedDeliveryArea.value.name})`
        : modeLabel('delivery')
      msgText += `\n${RTL}📦 ${modeLabel('whatsapp_method_label')}: ${methodText}\n${RTL}📍 العنوان: ${cleanAddress || 'غير محدد'}\n\n`
      if (selectedDeliveryArea.value) {
        msgText += `${RTL}💰 ${t('cart.whatsapp_subtotal')}: ${baseTotal} ${t('admin.currency')}\n${RTL}💵 ${modeLabel('delivery_cost_label')}: ${selectedDeliveryArea.value.price} ${t('admin.currency')}\n${RTL}💰 ${t('cart.whatsapp_final_total')}: *${baseTotal + Number(selectedDeliveryArea.value.price)} ${t('admin.currency')}*`
      } else {
        msgText += `${RTL}💰 الإجمالي: *${finalTotalText}*`
      }
    } else {
      msgText += `\n${RTL}📦 ${modeLabel('whatsapp_method_label')}: ${modeLabel('pickup_store')}\n\n${RTL}💰 الإجمالي: *${finalTotalText}*`
    }

    if (selectedPaymentMethodDetails.value) {
      const receiptNote =
        selectedPaymentMethodDetails.value.id === 'cash'
          ? ''
          : ' (مرفق إشعار التحويل)'
      msgText += `\n${RTL}💳 طريقة الدفع: *${selectedPaymentMethodDetails.value.name}*${receiptNote}`
    }

    return buildWhatsAppUrl(props.whatsappNumber, msgText)
  })

  const handleWhatsappOrderFinal = async () => {
    if (!ensureOfferRulesAllowCheckout()) return
    errors.value = { ...errors.value, name: '', phone: '', deliveryArea: '', addressDetail: '' }
    let hasError = false

    const nameValue = customerForm.value.name.trim()
    const nameErrKey = validateCustomerName(nameValue)
    if (nameErrKey) {
      errors.value.name = t(nameErrKey)
      hasError = true
    }

    if (props.phoneNumberEnabled) {
      const phoneErr = validatePhone(customerForm.value.phone)
      if (phoneErr) {
        errors.value.phone = phoneErr
        hasError = true
      }
    }

    if (customerForm.value.method === 'توصيل') {
      if (props.deliveryAreas?.length > 0 && !selectedDeliveryArea.value) {
        errors.value.deliveryArea = t('cart.err_delivery_required')
        hasError = true
      }
      const addressErrKey = validateDeliveryAddress(customerForm.value.addressDetail)
      if (addressErrKey) {
        errors.value.addressDetail = t(addressErrKey)
        hasError = true
      }
    }

    if (hasError) return

    if (!editingOrder.value && !isBuiltinDemoSlug(props.restaurantSlug)) {
      const cooldown = getCooldownRemainingSeconds()
      if (cooldown > 0) {
        $toast?.error(t('cart.err_cooldown', { seconds: cooldown }))
        return
      }
    }

    if (isBuiltinDemoSlug(props.restaurantSlug)) {
      saveCustomerInfo(
        {
          name: customerForm.value.name.trim().replace(/\s+/g, ' '),
          phone: normalizeDigits(customerForm.value.phone).trim(),
          addressDetail:
            customerForm.value.method === 'توصيل'
              ? customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')
              : '',
        },
        { recordAddress: customerForm.value.method === 'توصيل' }
      )
      saveCheckoutPrefs()

      const link = whatsappLink.value
      const isMobile =
        typeof navigator !== 'undefined' &&
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      if (isMobile) {
        window.location.href = link
      } else {
        window.open(link, '_blank')
      }
      addOrder({
        id: 'DEMO-' + Date.now().toString().slice(-4),
        dbId: null,
        restaurantId: props.restaurantUserId || props.restaurantSlug,
        restaurantSlug: props.restaurantSlug,
        items: [...cart.value],
        total: totalPrice.value,
        type: 'whatsapp',
        status: 'pending',
        time: new Date().toISOString(),
        customer: { ...customerForm.value },
      })
      $toast?.success(t('demo_bar.order_simulated'))
      setTimeout(() => {
        clearCart()
        cancelEditingOrder()
        showWhatsappCheckout.value = false
        hasPersistedCustomerData.value = true
        onClose()
      }, 300)
      return
    }

    isSubmitting.value = true
    let nextOrderNum: number | string | null = null
    let insertedId: any = null
    let resolvedRestaurantId = props.restaurantUserId

    try {
      const { restaurantId, activeSessionId } = await resolveRestaurantAndSession()
      resolvedRestaurantId = restaurantId
      nextOrderNum = await calculateNextOrderNumber(restaurantId, activeSessionId)

      const isDelivery = customerForm.value.method === 'توصيل'
      const finalTotal =
        isDelivery && selectedDeliveryArea.value
          ? totalPrice.value + Number(selectedDeliveryArea.value.price)
          : totalPrice.value

      if (editingOrder.value) {
        nextOrderNum = editingOrder.value.id
        const orderData: Record<string, any> = {
          items: cart.value,
          total_price: finalTotal,
        }
        if (customerForm.value.phone) orderData.customer_phone = normalizeDigits(customerForm.value.phone).trim()
        if (customerForm.value.name) orderData.customer_name = customerForm.value.name.trim().replace(/\s+/g, ' ')
        if (customerForm.value.addressDetail) orderData.delivery_address = customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')

        let updateQuery = client.from('orders').update(orderData)
        if (editingOrder.value.dbId) {
          updateQuery = updateQuery.eq('id', editingOrder.value.dbId)
        } else {
          const parsedNum = parseInt(editingOrder.value.id, 10)
          updateQuery = updateQuery
            .eq('user_id', restaurantId)
            .eq('order_number', isNaN(parsedNum) ? editingOrder.value.id : parsedNum)
        }
        await updateQuery

        updateHistoryOrder(editingOrder.value.id, {
          items: [...cart.value],
          total: finalTotal,
        })
      } else {
        const paymentSuffix = customerForm.value.paymentMethod ? `_${customerForm.value.paymentMethod}` : ''
        const orderPaymentMethod = `${isDelivery ? 'whatsapp_delivery' : 'whatsapp_pickup'}${paymentSuffix}`

        const orderData: Record<string, any> = {
          user_id: restaurantId,
          items: cart.value,
          total_price: finalTotal,
          status: 'pending',
        }
        if (activeSessionId) orderData.session_id = activeSessionId
        if (nextOrderNum) orderData.order_number = nextOrderNum
        if (customerForm.value.phone) orderData.customer_phone = normalizeDigits(customerForm.value.phone).trim()
        if (customerForm.value.name) orderData.customer_name = customerForm.value.name.trim().replace(/\s+/g, ' ')
        if (customerForm.value.addressDetail) orderData.delivery_address = customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')
        if (orderPaymentMethod) orderData.payment_method = orderPaymentMethod

        const { data: insertedOrder, error: insertError } = await client
          .from('orders')
          .insert(orderData)
          .select('id')
          .maybeSingle()

        if (insertedOrder?.id) insertedId = insertedOrder.id

        if (insertError) {
          const { data: fallbackOrder } = await client
            .from('orders')
            .insert({
              user_id: restaurantId,
              items: cart.value,
              total_price: finalTotal,
              status: 'pending',
            })
            .select('id')
            .maybeSingle()
          if (fallbackOrder?.id) insertedId = fallbackOrder.id
        }
      }

      recordOrderTimestamp()
      saveCustomerInfo(
        {
          name: customerForm.value.name.trim().replace(/\s+/g, ' '),
          phone: normalizeDigits(customerForm.value.phone).trim(),
          addressDetail:
            customerForm.value.method === 'توصيل'
              ? customerForm.value.addressDetail.trim().replace(/\s+/g, ' ')
              : '',
        },
        { recordAddress: customerForm.value.method === 'توصيل' }
      )
      saveCheckoutPrefs()
    } catch (err) {
      console.error('Supabase Order Insert Error:', err)
    } finally {
      isSubmitting.value = false
    }

    const link = whatsappLink.value
    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

    if (isMobile) {
      window.location.href = link
    } else {
      window.open(link, '_blank')
    }

    if (!editingOrder.value) {
      const displayOrderNum = nextOrderNum
        ? formatOrderNumber(nextOrderNum)
        : 'WA-' + Date.now().toString().slice(-4)

      addOrder({
        id: displayOrderNum,
        dbId: insertedId,
        restaurantId: resolvedRestaurantId || props.restaurantUserId || '',
        restaurantSlug: props.restaurantSlug || String(route.params.slug || ''),
        items: [...cart.value],
        total: totalPrice.value,
        type: 'whatsapp',
        status: 'pending',
        time: new Date().toISOString(),
        customer: { ...customerForm.value },
      })
    }

    setTimeout(() => {
      clearCart()
      cancelEditingOrder()
      showWhatsappCheckout.value = false
      hasPersistedCustomerData.value = true
      onClose()
    }, 300)
  }

  const closeCashierModal = () => {
    showCashierModal.value = false
    orderNumber.value = ''
  }

  return {
    locale,
    cart,
    increaseQty,
    decreaseQty,
    totalPrice,
    clearCart,
    editingOrder,
    cancelEditingOrder,
    cartOfferState,
    handleCloseCart,
    showCashierModal,
    showWhatsappCheckout,
    showCashierCheckout,
    isSubmitting,
    orderNumber,
    cashierPhone,
    tableNumber,
    queueNumber,
    selectedDeliveryArea,
    customerForm,
    savedAddresses,
    hasPersistedCustomerData,
    availablePaymentMethods,
    selectedPaymentMethodDetails,
    errors,
    persistCurrentCustomerFields,
    clearSavedCustomerInfo,
    removeSavedAddress,
    openCashierCheckout,
    placeCashierOrder,
    openWhatsappCheckout,
    handleWhatsappOrderFinal,
    closeCashierModal,
  }
}
