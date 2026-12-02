<template>
  <div
    class="relative z-[70] bg-slate-900 text-white border-b border-slate-800 px-3 py-2 text-xs"
    :dir="locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <div class="max-w-3xl mx-auto flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 min-w-0">
        <span class="hidden sm:inline font-bold text-slate-300 shrink-0">
          {{ $t('demo_bar.label') }}
        </span>

        <div ref="dropdownRef" class="relative min-w-0">
          <button
            type="button"
            :aria-expanded="isOpen"
            :aria-label="$t('demo_bar.label')"
            aria-haspopup="listbox"
            class="w-auto max-w-full flex items-center justify-between gap-2 bg-slate-800 hover:bg-slate-700/90 text-white font-bold text-xs rounded-full ps-3 pe-2.5 py-1.5 border transition-colors cursor-pointer"
            :class="
              isOpen
                ? 'border-orange-500 ring-2 ring-orange-500/20'
                : 'border-slate-700'
            "
            @click="isOpen = !isOpen"
          >
            <span class="flex items-center gap-2 min-w-0">
              <span class="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
              <span class="truncate">{{ $t(`demo_bar.${modelValue}`) }}</span>
            </span>
            <BaseIcon
              name="chevron-down"
              class="w-3.5 h-3.5 text-slate-300 shrink-0 transition-transform duration-200"
              :class="isOpen ? 'rotate-180 text-orange-400' : ''"
            />
          </button>

          <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 -translate-y-1 scale-95"
            enter-to-class="opacity-100 translate-y-0 scale-100"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 translate-y-0 scale-100"
            leave-to-class="opacity-0 -translate-y-1 scale-95"
          >
            <div
              v-if="isOpen"
              role="listbox"
              class="absolute top-full start-0 mt-1.5 w-60 max-w-[calc(100vw-1.5rem)] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-xl shadow-slate-950/60 p-1.5 z-[80] space-y-0.5"
            >
              <button
                v-for="mode in modes"
                :key="mode"
                type="button"
                role="option"
                :aria-selected="modelValue === mode"
                class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold text-start transition-colors border cursor-pointer"
                :class="
                  modelValue === mode
                    ? 'bg-orange-500/15 text-orange-300 border-orange-500/30'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white border-transparent'
                "
                @click="selectMode(mode)"
              >
                <span class="truncate">{{ $t(`demo_bar.${mode}`) }}</span>
                <BaseIcon
                  v-if="modelValue === mode"
                  name="check"
                  class="w-3.5 h-3.5 text-orange-400 shrink-0"
                />
              </button>
            </div>
          </Transition>
        </div>
      </div>

      <NuxtLink
        :to="localePath('/login?mode=signup')"
        class="px-3 sm:px-3.5 py-1.5 rounded-full bg-white text-slate-900 hover:bg-orange-50 font-extrabold text-xs transition-colors shrink-0 whitespace-nowrap"
      >
        {{ $t('demo_bar.cta') }}
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
defineProps({
  modelValue: {
    type: String,
    default: 'pro',
  },
  locale: {
    type: String,
    default: 'ar',
  },
});

const emit = defineEmits(['update:modelValue']);

const localePath = useLocalePath();
const modes = ['pro', 'basic', 'browse'];
const isOpen = ref(false);
const dropdownRef = ref(null);

const selectMode = (mode) => {
  emit('update:modelValue', mode);
  isOpen.value = false;
};

const handleClickOutside = (event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    isOpen.value = false;
  }
};

const handleKeydown = (event) => {
  if (event.key === 'Escape') {
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('keydown', handleKeydown);
});
</script>
