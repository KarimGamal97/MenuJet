<template>
  <!-- Restaurant Name -->
  <div class="md:col-span-2">
    <BaseInput
      v-model="form.business_name"
      :label="modeLabel('business_name_label')"
      :placeholder="modeLabel('business_name_placeholder')"
    />
  </div>

  <!-- Business Type Mode Selector -->
  <div class="md:col-span-2 p-5 bg-gray-50/70 rounded-3xl border border-gray-100 space-y-3">
    <div>
      <label class="block text-sm font-bold text-gray-800 px-1">
        {{ $t("business_modes.selector_label") }}
      </label>
      <p class="text-[11px] text-gray-400 font-bold mt-0.5 px-1">
        {{ $t("business_modes.selector_hint") }}
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button
        v-for="opt in businessTypeOptions"
        :key="opt.value"
        type="button"
        @click="form.business_type = opt.value"
        :class="[
          'p-4 rounded-2xl border-2 text-start transition-all cursor-pointer flex items-start gap-3',
          (form.business_type || 'products') === opt.value
            ? 'bg-white border-orange-500 shadow-sm ring-2 ring-orange-500/15'
            : 'bg-white/70 border-gray-200/80 hover:border-orange-200'
        ]"
      >
        <div
          :class="[
            'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
            (form.business_type || 'products') === opt.value
              ? 'bg-orange-600 text-white'
              : 'bg-gray-100 text-gray-500'
          ]"
        >
          <BaseIcon :name="opt.icon" class="w-5 h-5" />
        </div>
        <div class="min-w-0">
          <p class="text-sm font-black text-gray-900">{{ $t(opt.titleKey) }}</p>
          <p class="text-[11px] text-gray-500 font-medium mt-0.5 leading-relaxed">{{ $t(opt.descKey) }}</p>
        </div>
      </button>
    </div>
  </div>

  <!-- Logo Upload Section -->
  <div class="md:col-span-2 mb-2 p-5 bg-gray-50/60 rounded-3xl border border-gray-100">
    <label class="block text-sm font-bold mb-3 text-gray-800 px-1">
      {{ $t("admin.logo_section_title") }}
    </label>
    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <div class="relative w-20 h-20 bg-white rounded-2xl flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-200 shadow-xs shrink-0">
        <template v-if="logoUploading">
          <div class="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
            <div class="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </template>
        <img
          v-if="form.logo"
          :src="form.logo"
          class="w-full h-full object-cover"
          :class="{ 'opacity-50': logoUploading }"
        />
        <BaseIcon v-else name="photo" class="w-8 h-8 text-gray-300" />
      </div>

      <div class="flex-1 space-y-2">
        <div class="flex flex-wrap items-center gap-3">
          <label class="cursor-pointer">
            <BaseButton
              variant="outline"
              size="sm"
              :loading="logoUploading"
              @click="logoInputRef?.click()"
              type="button"
            >
              {{ form.logo ? $t("admin.change_logo") : $t("admin.choose_logo") }}
            </BaseButton>
            <input
              ref="logoInputRef"
              type="file"
              class="hidden"
              @change="emit('uploadLogo', $event)"
              accept="image/*"
              :disabled="logoUploading"
            />
          </label>

          <button
            v-if="form.logo"
            type="button"
            @click="form.logo = ''"
            class="text-xs text-red-500 hover:text-red-700 font-bold px-3 py-1.5 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
          >
            {{ $t("admin.delete_logo") }}
          </button>
        </div>

        <p class="text-xs text-gray-400 font-medium leading-relaxed">
          {{ $t("admin.logo_hint") }}
        </p>
      </div>
    </div>
  </div>

  <!-- Optional Cover Background Image -->
  <div class="md:col-span-2 mb-2 p-5 bg-gray-50/60 rounded-3xl border border-gray-100">
    <label class="text-sm font-bold mb-3 text-gray-800 px-1 flex items-center gap-1.5">
      <BaseIcon name="photo" class="w-4 h-4 text-orange-600" />
      <span>{{ $t("admin.bio_hub_cover_label") }}</span>
    </label>
    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <div class="relative h-24 w-full sm:w-44 bg-slate-900 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-200 shadow-xs shrink-0">
        <template v-if="coverUploading">
          <div class="absolute inset-0 bg-slate-900/70 flex items-center justify-center z-10">
            <div class="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </template>
        <img
          v-if="form.bio_hub_cover"
          :src="form.bio_hub_cover"
          alt=""
          class="w-full h-full object-cover"
          :class="{ 'opacity-50': coverUploading }"
        />
        <BaseIcon v-else name="photo" class="w-8 h-8 text-slate-600" />
      </div>

      <div class="flex-1 space-y-2">
        <div class="flex flex-wrap items-center gap-3">
          <label class="cursor-pointer">
            <BaseButton
              variant="outline"
              size="sm"
              :loading="coverUploading"
              @click="coverInputRef?.click()"
              type="button"
            >
              {{ form.bio_hub_cover ? $t("admin.bio_hub_cover_change") : $t("admin.bio_hub_cover_upload") }}
            </BaseButton>
            <input
              ref="coverInputRef"
              type="file"
              class="hidden"
              @change="emit('uploadCover', $event)"
              accept="image/jpeg,image/png,image/webp"
              :disabled="coverUploading"
            />
          </label>

          <button
            v-if="form.bio_hub_cover"
            type="button"
            @click="emit('removeCover')"
            class="text-xs text-red-500 hover:text-red-700 font-bold px-3 py-1.5 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
          >
            {{ $t("admin.bio_hub_cover_remove") }}
          </button>
        </div>

        <p class="text-xs text-gray-400 font-medium leading-relaxed">
          {{ $t("admin.bio_hub_cover_hint") }}
        </p>
      </div>
    </div>
  </div>

  <!-- Menu Slug & QR Code -->
  <div class="md:col-span-2">
    <label class="block text-sm font-bold mb-3 text-gray-700 px-1">{{ $t("admin.menu_slug") }}</label>
    <div
      class="flex items-center overflow-hidden bg-gray-100/90 rounded-2xl px-3 sm:px-4 border border-gray-200/80 shadow-xs gap-2 transition-all focus-within:ring-2 focus-within:ring-orange-500/20"
      dir="ltr"
    >
      <span class="text-gray-400 select-none flex items-center shrink-0" :title="$t('admin.slug_locked_title')">
        <BaseIcon name="lock" class="w-4 h-4" />
      </span>
      <input
        :value="menuUrl"
        readonly
        placeholder="https://getmenujet.com/menu/..."
        class="flex-1 min-w-0 w-full py-3.5 bg-transparent border-none outline-none font-bold text-gray-700 text-xs sm:text-sm select-all cursor-text"
        @click="($event.target as HTMLInputElement).select()"
      />
      <button
        type="button"
        @click="emit('copyUrl')"
        class="inline-flex items-center gap-1.5 bg-white hover:bg-orange-50 text-gray-700 hover:text-orange-600 border border-gray-200 hover:border-orange-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs shrink-0 cursor-pointer active:scale-95"
      >
        <BaseIcon name="copy" class="w-3.5 h-3.5 text-gray-500" />
        <span>{{ $t("admin.copy_link") }}</span>
      </button>
    </div>

    <div class="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-amber-50/80 border border-amber-200/60 rounded-2xl p-3.5 text-amber-900">
      <div class="flex items-start gap-2">
        <BaseIcon name="lock" class="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span class="font-medium text-[11px] sm:text-xs leading-relaxed">
          {{ $t("admin.slug_locked_note") }}
        </span>
      </div>
      <a
        :href="getSupportWhatsAppUrl($t('admin.slug_change_whatsapp_msg', { name: form.business_name || form.slug }))"
        target="_blank"
        class="inline-flex items-center justify-center w-full sm:w-auto gap-1.5 text-orange-600 hover:text-orange-700 font-black text-[11px] sm:text-xs shrink-0 hover:underline bg-white/90 px-3.5 py-2 rounded-xl border border-orange-100 shadow-2xs cursor-pointer transition-colors"
      >
        <BaseIcon name="whatsapp" class="w-3.5 h-3.5 fill-current" />
        <span>{{ $t("admin.contact_support_change") }}</span>
      </a>
    </div>

    <!-- QR Code Section -->
    <div
      v-if="form.slug"
      class="mt-4 flex flex-col sm:flex-row items-center gap-5 bg-orange-50/50 p-5 rounded-3xl border border-orange-100/50 animate-in fade-in slide-in-from-top-2 duration-500"
    >
      <div class="bg-white p-3 rounded-2xl shadow-sm border border-orange-50 shrink-0">
        <img :src="qrUrl" class="w-24 h-24" alt="Menu QR Code" />
      </div>
      <div class="flex-1 text-center sm:text-right">
        <h4 class="font-bold text-gray-800 text-sm mb-1">{{ $t("admin.qr_code_title") }}</h4>
        <p class="text-[10px] text-gray-400 font-bold leading-relaxed mb-4">
          {{ $t("admin.qr_code_subtitle") }}
        </p>
        <div class="flex flex-wrap justify-center sm:justify-start gap-2">
          <BaseButton
            variant="primary"
            size="sm"
            icon="copy"
            @click="emit('copyUrl')"
            class="!text-[10px] !px-5 !py-2.5"
          >
            {{ $t("admin.copy_link") }}
          </BaseButton>
          <BaseButton
            variant="outline"
            size="sm"
            icon="download"
            @click="emit('downloadQr')"
            class="!text-[10px] !px-5 !py-2.5 !bg-white"
          >
            {{ $t("admin.download_qr") }}
          </BaseButton>
          <NuxtLink
            :to="{ path: '/admin/qr-print', query: { slug: form.slug } }"
            target="_blank"
            class="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2.5 rounded-xl text-[10px] shadow-sm transition-all"
          >
            <BaseIcon name="print" class="w-3.5 h-3.5" />
            <span>{{ $t("admin.print_table_stand") }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>

  <!-- WhatsApp Number -->
  <div class="md:col-span-2">
    <BaseInput
      v-model="form.whatsapp_number"
      :label="$t('admin.whatsapp_number')"
      :placeholder="$t('admin.whatsapp_placeholder')"
      icon="phone"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  form: Record<string, any>
  logoUploading: boolean
  coverUploading?: boolean
  menuUrl: string
  qrUrl: string
}>()

const emit = defineEmits<{
  uploadLogo: [event: Event]
  uploadCover: [event: Event]
  removeCover: []
  copyUrl: []
  downloadQr: []
}>()

const logoInputRef = ref<HTMLInputElement | null>(null)
const coverInputRef = ref<HTMLInputElement | null>(null)
const { label: modeLabel } = useBusinessMode(() => props.form.business_type)

const businessTypeOptions = [
  {
    value: 'products',
    icon: 'store',
    titleKey: 'business_modes.products_title',
    descKey: 'business_modes.products_desc',
  },
  {
    value: 'services',
    icon: 'briefcase',
    titleKey: 'business_modes.services_title',
    descKey: 'business_modes.services_desc',
  },
] as const
</script>
