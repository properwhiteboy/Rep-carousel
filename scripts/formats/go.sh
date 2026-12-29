export NODE_PATH=$(npm root -g); n=$1; f=$(H=$n node shoot.js dur); h=$((f/2))
(H=$n node shoot.js film 0 $h $n-a.mp4 & H=$n node shoot.js film $h $f $n-b.mp4 & wait)
printf "file '$n-a.mp4'\nfile '$n-b.mp4'\n">$n.l; ffmpeg -v error -y -f concat -safe 0 -i $n.l -i $n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart $2 && ffprobe -v error -show_entries format=duration,size -of csv=p=0 $2
