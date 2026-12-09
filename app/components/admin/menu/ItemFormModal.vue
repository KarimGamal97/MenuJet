<template>
  <BaseModal
    :isOpen="isOpen"
    @close="emit('close')"
    :title="modeLabel(editingId ? 'edit_modal_title' : 'add_modal_title')"
    max-width="max-w-md"
  >
    <div class="space-y-4 mt-2">
      <BaseInput v-model="item.name" :label="modeLabel('item_name_label')" />

      <AdminMenuItemPricingSection :item="item" />

      <!-- Category Dropdown -->
      <div class="space-y-2 relative">
        <div class="relative">
          <label
            class="absolute -top-2 right-3 bg-white px-1.5 text-[10px] font-black uppercase tracking-wider text-gray-400 group-focus-within:text-orange-500 transition-colors z-10 pointer-events-none flex gap-2"
          >
            <span>{{ $t("admin.item_category") }}</span>
          </label>
          <button
            type="button"
            @click="isCategoryDropdownOpen = !isCategoryDropdownOpen"
            class="w-full p-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none flex items-center justify-between font-bold text-gray-800 shadow-sm transition-all focus:border-orange-500 focus:bg-white text-sm"
          >
            <span>{{ item.category || $t("admin.choose_category") }}</span>
            <BaseIcon
              name="chevron-down"
              class="w-4 h-4 text-orange-500 transition-transform duration-200"
              :class="{ 'rotate-180': isCategoryDropdownOpen }"
            />
          </button>

          <div
            v-if="isCategoryDropdownOpen"
            class="absolute top-full mt-2 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[60] animate-in slide-in-from-top-2 duration-200 p-2"
          >
            <button
              v-for="cat in availableCategories"
              :key="cat"
              type="button"
              @click="
                item.category = cat;
                isCategoryDropdownOpen = false;
              "
              :class="[
                'w-full text-right px-4 py-3 rounded-xl font-bold transition-colors text-sm',
                item.category === cat
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
                  : 'text-gray-600 hover:bg-orange-50 hover:text-orange-600',
              ]"
            >
              {{ cat }}
            </button>
          </div>
        </div>
        <div
          v-if="isCategoryDropdownOpen"
          @click="isCategoryDropdownOpen = false"
          class="fixed inset-0 z-[55]"
        ></div>
      </div>

      <!-- Short Description -->
      <div class="relative group !mt-6">
        <label
          class="absolute -top-2 right-3 bg-white px-1.5 text-[10px] font-black uppercase tracking-wider text-gray-400 group-focus-within:text-orange-500 transition-colors z-10 pointer-events-none flex gap-2"
        >
          <span>{{ $t("admin.item_description") }}</span>
          <span :class="item.description.length >= 100 ? 'text-red-400' : 'text-gray-300'">
            {{ item.description.length }}/100
          </span>
        </label>
        <textarea
          v-model="item.description"
          :placeholder="$t('admin.item_description_placeholder')"
          :maxlength="100"
          rows="2"
          class="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl outline-none focus:border-orange-500 transition-all text-sm font-bold text-gray-800 resize-none"
        />
      </div>

      <!-- Badge -->
      <div class="space-y-2">
        <BaseInput
          v-model="item.badge"
          :label="$t('admin.item_badge')"
          :placeholder="$t('admin.item_badge_placeholder')"
          :maxlength="20"
        />
      </div>

      <!-- Image Upload -->
      <div class="space-y-2">
        <label class="text-[10px] font-black text-gray-400 px-1 uppercase tracking-wider block">
          {{ $t("admin.item_image") }}
        </label>
        <div class="flex items-center gap-4">
          <div class="relative w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center overflow-hidden border border-gray-200 shrink-0">
            <template v-if="imageUploading">
              <div class="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
                <div class="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            </template>
            <img
              v-if="imageUrl"
              :src="imageUrl"
              class="w-full h-full object-cover"
              :class="{ 'opacity-50': imageUploading }"
            />
            <BaseIcon v-else name="photo" class="w-6 h-6 text-gray-300" />
          </div>
          <label class="flex-1 cursor-pointer">
            <div
              class="bg-white border-2 border-dashed border-gray-200 p-4 rounded-2xl text-center hover:border-orange-500 transition-colors"
              :class="{ 'opacity-50 cursor-not-allowed': imageUploading }"
            >
              <span class="text-xs font-bold text-gray-500">
                {{ imageUploading ? $t("admin.uploading_image") : "انقر لاختيار صوره" }}
              </span>
            </div>
            <input
              type="file"
              @change="emit('uploadFile', $event)"
              accept="image/*"
              class="hidden"
              :disabled="imageUploading"
            />
          </label>
        </div>
      </div>

      <BaseToggle
        v-model="item.available"
        :label="$t('admin.available')"
      />

      <!-- Extras Section -->
      <div class="mt-8 border-t border-gray-100 pt-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-black text-gray-800">{{ $t('admin.extras_label') }}</h3>
              <span v-if="!canAllowExtras" class="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                <BaseIcon name="bolt" class="w-3 h-3" />
                {{ $t('plans.basic_badge_short') }}
              </span>
            </div>
            <p class="text-[10px] text-gray-400 font-bold mt-0.5">{{ $t('admin.extras_subtitle') }}</p>
          </div>
          <BaseButton
            size="sm"
            variant="outline"
            icon="plus"
            @click="emit('addExtra')"
            class="!text-[10px] !px-3 !py-1.5"
          >
            {{ $t('admin.add_extra_btn') }}
          </BaseButton>
        </div>

        <div v-if="!canAllowExtras" class="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 text-center">
          <p class="text-xs font-bold text-amber-900 mb-2.5 flex items-center justify-center gap-1.5">
            <BaseIcon name="lock" class="w-3.5 h-3.5 shrink-0" />
            <span>{{ $t('plans.extras_lock_msg') }}</span>
          </p>
          <button
            type="button"
            @click="emit('openUpgradeForExtras')"
            class="inline-flex items-center gap-1 text-xs font-black bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-4 py-2 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer"
          >
            <BaseIcon name="bolt" class="w-3.5 h-3.5" />
            {{ $t('plans.upgrade_btn') }}
          </button>
        </div>

        <div v-else class="space-y-3">
          <div v-for="(extra, i) in item.extras" :key="i" class="flex gap-2 items-center animate-in slide-in-from-right-2 duration-300">
            <div class="flex-1 bg-gray-50 rounded-2xl flex items-center px-3 border-2 border-transparent focus-within:border-orange-400 transition-all">
              <input
                v-model="extra.name"
                type="text"
                :placeholder="$t('admin.extra_name_placeholder')"
                class="w-full py-3 bg-transparent outline-none font-bold text-xs text-gray-800"
              />
            </div>
            <div class="w-20 bg-gray-50 rounded-2xl flex items-center px-3 border-2 border-transparent focus-within:border-orange-400 transition-all">
              <input
                v-model.number="extra.price"
                type="number"
                :placeholder="$t('common.price')"
                class="w-full py-3 bg-transparent outline-none font-bold text-xs text-center text-orange-600"
              />
            </div>
            <button @click="item.extras.splice(i, 1)" class="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors shrink-0">
              <BaseIcon name="trash" class="w-4 h-4" />
            </button>
          </div>

          <div v-if="!item.extras?.length" class="text-center py-6 border-2 border-dashed border-gray-100 rounded-2xl">
            <p class="text-[11px] text-gray-300 font-bold">{{ $t('admin.no_extras_msg') }}</p>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex gap-3">
        <BaseButton variant="secondary" fullWidth @click="emit('close')">
          {{ $t("common.cancel") }}
        </BaseButton>
        <BaseButton
          :loading="actionLoading"
          :disabled="imageUploading"
          fullWidth
          @click="emit('save')"
        >
          {{ $t("admin.save") }}
        </BaseButton>
      </div>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const { label: modeLabel } = useBusinessMode()

defineProps<{
  isOpen: boolean
  editingId: string | number | null
  item: any
  availableCategories: string[]
  imageUrl: string
  imageUploading: boolean
  actionLoading: boolean
  canAllowExtras: boolean
}>()

const emit = defineEmits<{
  close: []
  save: []
  uploadFile: [event: Event]
  addExtra: []
  openUpgradeForExtras: []
}>()

const isCategoryDropdownOpen = ref(false)
</script>
