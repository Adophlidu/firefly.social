import MusicBgIcon from '@dimensiondev/assets/music-bg.svg';
import { SIGNUP_AUDIO_ID } from '@dimensiondev/constants/static';
import { MusicIcon } from '@dimensiondev/icons/MusicIcon';
import { MusicOffIcon } from '@dimensiondev/icons/MusicOffIcon';
import { motion } from 'framer-motion';
import { memo, useEffect, useState } from 'react';

import { toggleSignupAudio } from '#/app/[locale]/(whiteboard)/signup/pages/audio.js';

export const MusicTogglePlay = memo(function MusicTogglePlay() {
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        const audio = document.getElementById(SIGNUP_AUDIO_ID) as HTMLAudioElement | null;
        if (!audio) return;

        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);

        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);

        return () => {
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
        };
    }, []);

    return (
        <motion.button
            className="absolute right-[3.3%] top-[3.7%] z-20 flex size-10 items-center justify-center"
            onClick={toggleSignupAudio}
            whileTap={{ scale: 0.9 }}
        >
            <MusicBgIcon className="absolute inset-0" width={40} height={40} />
            {isPlaying ? (
                <MusicIcon width={24} height={24} variant="filled" className="z-1 animate-spin duration-[1.5s]" />
            ) : (
                <MusicOffIcon width={24} height={24} className="z-1" />
            )}
        </motion.button>
    );
});
