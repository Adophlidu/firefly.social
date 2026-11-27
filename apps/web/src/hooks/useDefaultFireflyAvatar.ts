import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

export function useDefaultFireflyAvatar() {
    const isDarkMode = useIsDarkMode();

    return isDarkMode ? '/image/firefly-dark-avatar.svg' : '/image/firefly-light-avatar.svg';
}
