'use client';

import DarkLogo from '@dimensiondev/assets/logo.dark.svg';
import LightLogo from '@dimensiondev/assets/logo.light.svg';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, memo } from 'react';

import { Menu } from '#/components/SideBar/Menu.js';
import { dynamic } from '#/esm/dynamic.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

const Footer = dynamic(() => import('#/components/SideBar/Footer.js').then((x) => x.Footer), {
    ssr: false,
});

export const SideBarForMobile = memo(function SideBarForMobile() {
    const isDarkMode = useIsDarkMode();

    const { sidebarOpen, updateSidebarOpen } = useNavigatorState();

    return (
        <Transition.Root show={sidebarOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50 md:hidden" onClose={() => updateSidebarOpen(false)}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-main/25 bg-opacity-30" />
                </Transition.Child>

                <div className="fixed inset-0 flex">
                    {/* Two layers like X's mobile drawer: the nav list scrolls on its own, and the
                        login / app actions stay pinned at the bottom so they stay reachable. */}
                    <Dialog.Panel className="relative mr-16 flex h-full w-full max-w-[280px] flex-1">
                        <Transition.Child
                            as={Fragment}
                            enter="transition ease-in-out duration-300 transform"
                            enterFrom="-translate-x-full"
                            enterTo="translate-x-0"
                            leave="transition ease-in-out duration-300 transform"
                            leaveFrom="translate-x-0"
                            leaveTo="-translate-x-full"
                        >
                            <div className="relative z-50 flex h-full w-[280px] flex-col border-r border-line bg-white dark:bg-black">
                                <div className="-ml-2 flex h-16 shrink-0 items-center px-3">
                                    {isDarkMode ? (
                                        <DarkLogo width={169} height={80} />
                                    ) : (
                                        <LightLogo width={169} height={80} />
                                    )}
                                </div>
                                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
                                    <Menu footer="none" />
                                </div>
                                <div className="shrink-0 border-t border-line px-3 pt-4">
                                    <Footer sticky />
                                </div>
                                <div className="absolute right-0 top-0 z-50 flex w-16 justify-center pt-4">
                                    <CloseButton className="-m-1" onClick={() => updateSidebarOpen(false)} />
                                </div>
                            </div>
                        </Transition.Child>
                    </Dialog.Panel>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
