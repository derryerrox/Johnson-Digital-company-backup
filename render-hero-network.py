import cv2, numpy as np, math, subprocess, pathlib, sys, os
W,H,FPS,N=1280,720,24,288
out=pathlib.Path(sys.argv[1])
# Hand-drawn simplified continental polygons in lon/lat; decorative, deliberately not geopolitical.
continents=[
[(-168,62),(-149,70),(-125,73),(-95,78),(-70,66),(-54,48),(-73,43),(-79,30),(-91,18),(-105,22),(-116,31),(-127,48),(-153,59)],
[(-81,13),(-66,12),(-49,0),(-34,-9),(-42,-24),(-54,-39),(-67,-56),(-74,-43),(-80,-15)],
[(-11,36),(-10,58),(7,72),(31,70),(42,55),(37,43),(28,36),(13,37)],
[(-18,33),(7,37),(34,30),(51,11),(42,-15),(27,-35),(13,-36),(-3,-20),(-16,10)],
[(31,39),(39,64),(69,74),(112,76),(169,64),(180,54),(143,45),(134,31),(121,22),(109,8),(101,3),(91,19),(78,9),(63,24),(45,28)],
[(96,11),(121,8),(143,-1),(153,-9),(128,-8),(103,1)],
[(113,-12),(130,-9),(153,-26),(151,-40),(132,-44),(114,-35)],
[(-53,60),(-45,78),(-25,83),(-20,73),(-37,60)]
]
polys=[np.array(p,dtype=np.float32) for p in continents]
def sphere(lat,lon):
    l=np.radians(lat); s=np.radians(lon)
    return np.stack([np.cos(l)*np.sin(s),np.sin(l),np.cos(l)*np.cos(s)],axis=-1)
pts=[]; lands=[]
for lat in np.arange(-78,79,3.4):
    step=3.5/max(.35,math.cos(math.radians(lat)))
    for lon in np.arange(-180,180,step):
        pts.append(sphere(lat,lon))
        lands.append(any(cv2.pointPolygonTest(p,(float(lon),float(lat)),False)>=0 for p in polys))
pts=np.array(pts); lands=np.array(lands)
cities=[(51,-.1),(40,-74),(34,-118),(1,104),(-1,37),(25,55),(35,139),(19,73),(-23,-46),(-26,28),(52,13),(-34,151)]
city=np.array([sphere(lat,lon) for lat,lon in cities])
edges=[(0,1),(0,4),(0,5),(0,10),(1,2),(1,8),(4,5),(4,9),(5,7),(7,3),(3,6),(3,11),(5,6)]
arcs=[]
for a,b in edges:
    va,vb=city[a],city[b]
    omega=np.arccos(np.clip(va@vb,-1,1)); t=np.linspace(0,1,88)
    arc=np.sin((1-t)*omega)[:,None]/np.sin(omega)*va + np.sin(t*omega)[:,None]/np.sin(omega)*vb
    arc*= (1+.16*np.sin(np.pi*t))[:,None]
    arcs.append(arc)
# fixed background; RGB values converted to BGR for OpenCV
yy,xx=np.mgrid[0:H,0:W]; g=np.exp(-(((xx-1000)/450)**2+((yy-370)/390)**2))
base=np.empty((H,W,3),np.float32)
for i,(a,b) in enumerate(zip((31,16,31),(67,36,77))):base[:,:,i]=a+(b-a)*g
rng=np.random.default_rng(73)
noise=rng.normal(0,.8,(H,W)).astype(np.float32)
base=np.clip(base+noise[:,:,None],0,255).astype(np.uint8)
# Fine editorial grid, intentionally almost invisible near headline.
for x in range(720,W,44):cv2.line(base,(x,0),(x,H),(45,28,53),1,cv2.LINE_AA)
for y in range(0,H,44):cv2.line(base,(700,y),(W,y),(43,25,49),1,cv2.LINE_AA)
def circle(img,p,r,color,w=-1):cv2.circle(img,tuple(map(int,p)),int(r),color,w,cv2.LINE_AA)
def polyline(img,p,c,w=1):cv2.polylines(img,[np.asarray(p,dtype=np.int32)],False,c,w,cv2.LINE_AA)
def rr(img,x,y,w,h,rad,fill,border):
    cv2.rectangle(img,(x+rad,y),(x+w-rad,y+h),fill,-1)
    cv2.rectangle(img,(x,y+rad),(x+w,y+h-rad),fill,-1)
    for cx,cy in [(x+rad,y+rad),(x+w-rad,y+rad),(x+rad,y+h-rad),(x+w-rad,y+h-rad)]:circle(img,(cx,cy),rad,fill)
    cv2.line(img,(x+rad,y),(x+w-rad,y),border,1,cv2.LINE_AA);cv2.line(img,(x+rad,y+h),(x+w-rad,y+h),border,1,cv2.LINE_AA)
    cv2.line(img,(x,y+rad),(x,y+h-rad),border,1,cv2.LINE_AA);cv2.line(img,(x+w,y+rad),(x+w,y+h-rad),border,1,cv2.LINE_AA)
    for cx,cy,a in [(x+rad,y+rad,180),(x+w-rad,y+rad,270),(x+w-rad,y+h-rad,0),(x+rad,y+h-rad,90)]:cv2.ellipse(img,(cx,cy),(rad,rad),0,a,a+90,border,1,cv2.LINE_AA)
def render(i):
    t=2*np.pi*i/N
    im=base.copy(); glow=np.zeros_like(im); dark=(62,35,70); rose=(169,160,201); pearl=(244,242,248)
    cx,cy,R=955,355,254
    # halo and orb surface
    cv2.circle(im,(cx,cy),R,(45,25,52),-1,cv2.LINE_AA)
    for r,c in [(R+1,(109,66,135)),(R+7,(66,42,88)),(R+19,(52,33,64))]:circle(im,(cx,cy),r,c,1)
    cv2.ellipse(im,(cx,cy),(331,105),-24,0,360,(95,58,115),1,cv2.LINE_AA)
    cv2.ellipse(im,(cx,cy),(319,116),25,0,360,(69,47,87),1,cv2.LINE_AA)
    # Rotate map at fixed angular velocity; start/end are exact periodic phase.
    a=t+.55; tilt=.17
    ry=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
    rx=np.array([[1,0,0],[0,np.cos(tilt),-np.sin(tilt)],[0,np.sin(tilt),np.cos(tilt)]])
    rot=ry@rx
    def proj(p):
        xyz=p@rot
        return np.stack([cx+R*xyz[:,0],cy-R*xyz[:,1]],axis=1),xyz[:,2]
    # Wire graticule
    for la in [-60,-30,0,30,60]:
        vv=sphere(np.full(181,la),np.linspace(-180,180,181));pp,z=proj(vv)
        for j in range(len(pp)-1):
            if min(z[j:j+2])>0:cv2.line(im,tuple(pp[j].astype(int)),tuple(pp[j+1].astype(int)),(69,42,86),1,cv2.LINE_AA)
    for lo in range(-180,180,45):
        vv=sphere(np.linspace(-90,90,91),np.full(91,lo));pp,z=proj(vv)
        for j in range(len(pp)-1):
            if min(z[j:j+2])>0:cv2.line(im,tuple(pp[j].astype(int)),tuple(pp[j+1].astype(int)),(65,40,79),1,cv2.LINE_AA)
    pp,z=proj(pts)
    for p,depth,land in zip(pp,z,lands):
        if depth<.035:continue
        if land:
            c=tuple(int(v*(.48+.47*depth)) for v in rose);circle(im,p,1 if depth<.45 else 2,c)
        else:circle(im,p,1,(61+int(20*depth),36+int(14*depth),79+int(22*depth)))
    for k,arc in enumerate(arcs):
        p,z=proj(arc)
        for j in range(len(p)-1):
            if min(z[j:j+2])>.03:
                c=(122,81,150);cv2.line(im,tuple(p[j].astype(int)),tuple(p[j+1].astype(int)),c,1,cv2.LINE_AA)
        u=(i/N*2+k*.173)%1; j=min(len(p)-1,int(u*(len(p)-1)))
        if z[j]>.10:circle(glow,p[j],8,(90,65,150));circle(im,p[j],3,pearl)
    p,z=proj(city)
    for k,(point,d) in enumerate(zip(p,z)):
        if d>.12:
            r=4+3*(.5+.5*np.sin(t*3+k));circle(glow,point,10,(100,80,175));circle(im,point,2,pearl);circle(im,point,r,(150,112,192),1)
    # orbital signal particles
    for j in range(8):
        q=t+j*np.pi/4; x=331*np.cos(q);y=105*np.sin(q);angle=-24*np.pi/180
        p=(cx+x*np.cos(angle)-y*np.sin(angle),cy+x*np.sin(angle)+y*np.cos(angle))
        circle(glow,p,7,(80,65,140));circle(im,p,2,rose)
    # Layered floating abstract analytics cards. No real stats/claims/labels.
    cards=im.copy()
    dy=int(5*np.sin(t)); x,y,w,h=1050,115+dy,166,108
    rr(cards,x,y,w,h,11,(54,34,65),(139,96,160))
    cv2.line(cards,(x+13,y+18),(x+61,y+18),rose,2,cv2.LINE_AA)
    for yv in [38,61,84]:cv2.line(cards,(x+12,y+yv),(x+w-12,y+yv),(82,53,100),1,cv2.LINE_AA)
    points=[]
    for j,v in enumerate([70,60,65,45,48,30,26]):
        points.append((x+15+j*22,y+v+int(3*np.sin(t*2+j*.8))))
    polyline(cards,points,rose,2)
    for p0 in points:circle(cards,p0,2,pearl)
    x,y,w,h=1058,508+int(5*np.sin(t+1)),166,115
    rr(cards,x,y,w,h,11,(54,34,65),(139,96,160))
    cv2.line(cards,(x+13,y+17),(x+53,y+17),rose,2,cv2.LINE_AA)
    for j,height in enumerate([23,37,34,52,66,76]):
        h0=int(height+4*np.sin(t*2+j)); xp=x+14+j*24
        cv2.rectangle(cards,(xp,y+100-h0),(xp+15,y+100),(113+j*8,69+j*8,139+j*9),-1)
    cv2.line(cards,(x+12,y+100),(x+w-10,y+100),(91,60,110),1,cv2.LINE_AA)
    x,y,w,h=726,510+int(4*np.sin(t+2)),123,86
    rr(cards,x,y,w,h,10,(53,31,64),(121,78,148))
    for j,length in enumerate([53,35,64]):
        cv2.line(cards,(x+13,y+16+j*21),(x+13+length,y+16+j*21),(141,104,177),3,cv2.LINE_AA)
        circle(cards,(x+104,y+16+j*21),3,rose)
    im=cv2.addWeighted(im,.37,cards,.63,0)
    # Generic social-media symbols: camera, play, message, and share.
    for j,(xp,yp) in enumerate([(740,160),(835,88),(1190,365),(717,397)]):
        yp+=int(7*np.sin(t+j))
        circle(im,(xp,yp),19,(69,42,83));circle(im,(xp,yp),19,(150,102,180),1);circle(glow,(xp,yp),11,(53,42,87))
        if j==0:
            rr(im,xp-8,yp-8,16,16,4,(69,42,83),rose);circle(im,(xp,yp),4,rose,1);circle(im,(xp+5,yp-5),1,rose)
        elif j==1:
            cv2.fillConvexPoly(im,np.array([[xp-5,yp-7],[xp+8,yp],[xp-5,yp+7]]),rose,cv2.LINE_AA)
        elif j==2:
            cv2.ellipse(im,(xp,yp-1),(9,6),0,0,360,rose,1,cv2.LINE_AA);polyline(im,[(xp-5,yp+4),(xp-8,yp+8),(xp-1,yp+5)],rose)
        else:
            for kx,ky in [(xp-7,yp),(xp+6,yp-7),(xp+6,yp+7)]:circle(im,(kx,ky),2,rose)
            cv2.line(im,(xp-7,yp),(xp+6,yp-7),rose,1,cv2.LINE_AA);cv2.line(im,(xp-7,yp),(xp+6,yp+7),rose,1,cv2.LINE_AA)
    glow=cv2.GaussianBlur(glow,(0,0),6);im=cv2.addWeighted(im,1,glow,.9,0)
    return im
ffmpeg=os.environ.get('FFMPEG_BIN','ffmpeg')
video=out/'hero-digital-network-loop.mp4'
cmd=[ffmpeg,'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str(video)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(N):
    f=render(i)
    if i==0:cv2.imwrite(str(out/'hero-digital-network-poster.jpg'),f,[cv2.IMWRITE_JPEG_QUALITY,94])
    proc.stdin.write(f.tobytes())
    if i%72==0: print('Rendered',i,flush=True)
proc.stdin.close()
if proc.wait()!=0: raise RuntimeError('Encoding failed')
print('Rendered original seamless background:',video,video.stat().st_size)
