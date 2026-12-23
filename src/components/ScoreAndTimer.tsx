import { useGameLogic } from '../hooks/useGameLogic';

import styles from './score-and-timer.module.scss';

const GAME_DURATION = 5 * 60;

export const ScoreAndTimer = () => {
    const { scores, blueScores, orangeScores, startGame, timeLeft, winner, isProlongation,  isInProgress, isPaused, pause } =
        useGameLogic(GAME_DURATION);

    return (
        <div className={styles.timer}>
            <img src='/timer.png' />
            <div className={styles.blue} onClick={blueScores}>
                {scores.blue}
                <span>{scores.blue}</span>
            </div>
            {winner ? (
                <div className={styles.winner} onClick={startGame}>
                    <div className={styles[winner === 'orange' ? 'orange' : 'blue']}>{winner[0].toUpperCase() + winner.slice(1)}</div>wins!
                </div>
            ) : isInProgress ? (
                <div
                    className={[styles.time, ...(isProlongation ? [styles.prolongation] : []), ...(isPaused ? [styles.paused] : [])].join(
                        ' '
                    )}
                    onClick={pause}>
                    {timeLeft.minutes}:{timeLeft.seconds.toString().padStart(2, '0')}
                </div>
            ) : (
                <div className={styles.welcome} onClick={startGame}>
                    <div>
                        Welcome to <b>IRL</b>
                    </div>
                    <img src='/logo.png' />
                </div>
            )}

            <div className={styles.orange} onClick={orangeScores}>
                {scores.orange}
                <span>{scores.orange}</span>
            </div>
        </div>
    );
};
