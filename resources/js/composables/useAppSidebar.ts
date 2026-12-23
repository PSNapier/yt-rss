import { ref } from 'vue';

// The phone drawer. The layout is persistent but each page renders its own
// top bar, so the menu button and the drawer share this ref.
const drawerOpen = ref(false);

export function useAppSidebar() {
    return { drawerOpen };
}
