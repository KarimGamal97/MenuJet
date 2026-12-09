<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
    >
      <div class="bg-white rounded-[2.5rem] p-6 sm:p-8 max-w-md w-full text-center shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
        <div class="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-sm shadow-red-100">
          <BaseIcon name="lock" class="w-8 h-8" />
        </div>

        <h2 class="text-2xl font-black text-gray-900 mb-2">
          {{ $t('admin.subscription_expired_title') }}
        </h2>

        <p class="text-sm font-medium text-gray-500 mb-6 leading-relaxed">
          <i18n-t keypath="admin.subscription_expired_desc" tag="span">
            <template #name>
              <span class="font-bold text-gray-800">{{ profileName }}</span>
            </template>
          </i18n-t>
        </p>

        <div class="space-y-3">
          <a
            :href="getSupportWhatsAppUrl($t('admin.renew_whatsapp_msg', { name: profileName }))"
            target="_blank"
            class="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl shadow-lg shadow-emerald-600/25 transition-all active:scale-95"
          >
            <BaseIcon name="whatsapp" class="w-5 h-5 fill-current" />
            <span>{{ $t('admin.renew_whatsapp_btn') }}</span>
          </a>

          <button
            type="button"
            @click="emit('logout')"
            class="w-full py-3 px-4 text-sm font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-2xl transition-all cursor-pointer"
          >
            {{ $t('admin.logout') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  profileName: string
}>()

const emit = defineEmits<{
  logout: []
}>()

useBodyScrollLock(() => props.open)
</script>
