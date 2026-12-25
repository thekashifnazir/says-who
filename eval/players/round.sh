#!/bin/bash
# Four kinds of player at once: two on their own, and a pair. round.sh <site> <tag>
cd "$(dirname "$0")"; S=$1 T=$2; mkdir -p runs
./play.sh "$S" "$T-knowall" 5411 "You're Dev, 34, on the sofa, a bit bored. You like quizzes, you think you know everything, and you hate backing down." > "runs/$T-1.log" 2>&1 &
./play.sh "$S" "$T-careful" 5412 "You're Ruth, 61. You're careful, you read everything, you don't play games on your phone, and you're easily put off by anything you don't follow." > "runs/$T-2.log" 2>&1 &
if [ "${3:-1}" = 1 ]; then A="You're Marcus, 29. You've been arguing with your friend Priya for weeks: you say penguins have knees, Priya says they don't. You're sure you're right. You want to win."; B="You're Priya, 31, at work and only half paying attention. Marcus says penguins have knees. You think that's nonsense, and you're stubborn, but you don't like looking daft."
else A="You're Lena, 42. Your mate Tom swears a jiffy is just a saying. You say it's a real unit of time. You're fairly sure, not certain."; B="You're Tom, 45, never wrong about anything, or so you think. Lena says a jiffy is a real unit of time. Rubbish, you say, it's only a figure of speech."; fi
./play.sh "$S" "$T-pair" 5413 "$A" "$B" > "runs/$T-3.log" 2>&1 &
wait; cat runs/"$T"-?.log | sed 's/\x1b\][^\x07]*\x07//g'
