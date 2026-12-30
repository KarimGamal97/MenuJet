<template>
  <div class="md:col-span-2 pt-6 border-t border-gray-100 mt-4">
    <div class="flex items-center justify-between gap-3 mb-4 px-1">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
          <BaseIcon name="sparkles" class="w-5 h-5 text-orange-600" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <label class="text-sm font-bold text-gray-800 block">{{ $t('admin.announcement_title') }}</label>
            <span class="inline-flex items-center gap-1 text-[10px] bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-black whitespace-nowrap shrink-0">
              <BaseIcon name="crown" class="w-3 h-3 shrink-0" />
              {{ $t("plans.pro_name") }}
            </span>
          </div>
          <p class="text-[10px] text-gray-400 font-bold mt-0.5">
            {{ $t('admin.announcement_subtitle') }}
          </p>
        </div>
      </div>
    </div>

    <div class="bg-gray-50/50 rounded-3xl border border-gray-100 p-4 space-y-4">
      <BaseToggle
        v-model="form.announcement_enabled"
        :label="$t('admin.announcement_toggle')"
        :locked="!isPro"
        :badge="$t('plans.pro_badge_short')"
        @lock-click="emit('openUpgrade', $t('admin.announcement_short_title'), $t('plans.pro_badge_short'), $t('admin.announcement_lock_msg'))"
        class="!bg-white"
      />

      <div v-if="form.announcement_enabled && isPro" class="space-y-3 animate-in slide-in-from-top-2 duration-200">
        <div class="space-y-1.5">
          <label class="text-xs font-bold text-gray-700 block px-1">
            {{ $t('admin.announcement_text_label') }}
          </label>
          <input
            v-model="form.announcement_text"
            type="text"
            dir="auto"
            :placeholder="$t('admin.announcement_placeholder')"
            class="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
          />
        </div>

        <!-- Schedule Start & End Date/Time -->
        <div class="bg-white rounded-2xl border border-gray-200/80 p-3.5 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-black text-gray-800">
                {{ $t('admin.announcement_schedule_title') }}
              </span>
              <span
                v-if="scheduleStatus"
                :class="[
                  'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black',
                  scheduleStatus === 'expired'
                    ? 'bg-red-100 text-red-700'
                    : scheduleStatus === 'scheduled'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-700',
                ]"
              >
                {{ $t(`admin.announcement_status_${scheduleStatus}`) }}
              </span>
            </div>

            <button
              v-if="form.announcement_starts_at || form.announcement_ends_at"
              type="button"
              @click="clearSchedule"
              class="text-[11px] font-black text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
            >
              {{ $t('admin.announcement_clear_schedule') }}
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.announcement_starts_at') }}
              </label>
              <input
                v-model="form.announcement_starts_at"
                type="datetime-local"
                dir="ltr"
                class="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.announcement_ends_at') }}
              </label>
              <input
                v-model="form.announcement_ends_at"
                type="datetime-local"
                dir="ltr"
                :min="form.announcement_starts_at || undefined"
                class="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <p class="text-[11px] font-medium text-gray-400 leading-relaxed">
            {{ $t('admin.announcement_schedule_hint') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  form: Record<string, any>
  isPro: boolean
}>()

const emit = defineEmits<{
  openUpgrade: [featureName: string, badge: string, customMsg: string]
}>()

const clearSchedule = () => {
  props.form.announcement_starts_at = ''
  props.form.announcement_ends_at = ''
}

const scheduleStatus = computed<'active' | 'scheduled' | 'expired' | null>(() => {
  const startRaw = props.form.announcement_starts_at
  const endRaw = props.form.announcement_ends_at
  if (!startRaw && !endRaw) return null

  const now = Date.now()
  const startMs = startRaw ? Date.parse(startRaw) : NaN
  const endMs = endRaw ? Date.parse(endRaw) : NaN

  if (!Number.isNaN(endMs) && now > endMs) return 'expired'
  if (!Number.isNaN(startMs) && now < startMs) return 'scheduled'
  return 'active'
})
</script>
