// Générateur de niveaux d'Engrenages : tire une machine au hasard, la résout (largeur d'abord, nombre de roues minimal prouvé), écrit du JSON.
// gcc -O3 -march=native -o /tmp/gen tools/engrenages-gen.c -lm ; /tmp/gen <profil 0-7> <graine> <nombre>   (assemblage : tools/engrenages.sh)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#define MAXP 8
#define CAP 700000
typedef unsigned char u8;typedef uint16_t u16;typedef uint64_t u64;
static u64 rs;static double R(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (rs>>11)/9007199254740992.0;}static int RI(int n){return (int)(R()*n);}
// contact : d² entre centres ; minimum autorisé sinon chevauchement
static const int TOUCH[3][3]={{1,2,4},{2,4,-1},{4,-1,9}},MIN2[3][3]={{1,2,4},{2,4,6},{4,6,9}};
static const double T[3]={8,16,24};
typedef struct{int type,x,y,s,d;}Fix;
static int W,H,nf,nb,peg[80],B[4][2],stock[3];static Fix F[12];static u64 Z[80*3];
typedef struct{u16 p[MAXP];}St;
static St *cur,*nxt;static u64 *hs;static const int HN=1<<22;
static int in(int x,int y,int s){int m=s?1:0;return x>=m&&y>=m&&x<W-m&&y<H-m;}
// g : toutes les roues ; renvoie -1 (échec), sinon nombre de cibles entraînées ; w = vitesses
static int eval(const u16*p,int n,int*gx,int*gy,int*gs,double*w){int N=nf+n;for(int i=0;i<nf;i++){gx[i]=F[i].x;gy[i]=F[i].y;gs[i]=F[i].s;w[i]=0;}
  for(int i=0;i<n;i++){int q=p[i]/3;gx[nf+i]=q%W;gy[nf+i]=q/W;gs[nf+i]=p[i]%3;w[nf+i]=0;}
  int Q[32],qn=0;for(int i=0;i<nf;i++)if(F[i].type==0){w[i]=F[i].d*8/T[F[i].s];Q[qn++]=i;}
  for(int q=0;q<qn;q++){int a=Q[q];if(a<nf){if(F[a].type==2)return -1;if(F[a].type==1&&F[a].d&&F[a].d*w[a]<0)return -1;}
    for(int b=0;b<N;b++){if(b==a)continue;int dx=gx[a]-gx[b],dy=gy[a]-gy[b],d2=dx*dx+dy*dy;double v=0;
      if(d2==TOUCH[gs[a]][gs[b]])v=-w[a]*T[gs[a]]/T[gs[b]];
      else{int pa=gy[a]*W+gx[a],pb=gy[b]*W+gx[b],k=0;for(int c=0;c<nb;c++)if((B[c][0]==pa&&B[c][1]==pb)||(B[c][1]==pa&&B[c][0]==pb))k=1;if(!k)continue;v=w[a];}
      if(w[b]!=0){if(fabs(w[b]-v)>1e-9)return -1;}else{w[b]=v;Q[qn++]=b;}}}
  int t=0;for(int i=0;i<nf;i++)if(F[i].type==1&&w[i]!=0)t++;return t;}
static int legal(int x,int y,int s,const int*gx,const int*gy,const int*gs,int N){if(!in(x,y,s))return 0;for(int i=0;i<N;i++){int dx=x-gx[i],dy=y-gy[i];if(dx*dx+dy*dy<MIN2[s][gs[i]])return 0;}return 1;}
static int hadd(u64 h){if(!h)h=1;int i=h&(HN-1);while(hs[i]){if(hs[i]==h)return 0;i=(i+1)&(HN-1);}hs[i]=h;return 1;}
static long states;static int nsol;static St first;
static int solve(int maxd,int nt){int nc=1;memset(cur,0,sizeof(St));states=0;int gx[32],gy[32],gs[32];double w[32];
  for(int d=0;d<maxd;d++){int nn=0;nsol=0;memset(hs,0,sizeof(u64)*HN);
    for(int i=0;i<nc;i++){u16*p=cur[i].p;eval(p,d,gx,gy,gs,w);int N=nf+d,use[3]={0,0,0};for(int k=0;k<d;k++)use[p[k]%3]++;u64 h0=0;for(int k=0;k<d;k++)h0^=Z[p[k]];
      for(int s=0;s<3;s++){if(use[s]>=stock[s])continue;for(int q=0;q<W*H;q++){if(!peg[q])continue;int x=q%W,y=q/W;
          int t=0;for(int a=0;a<N&&!t;a++)if(w[a]!=0){int dx=x-gx[a],dy=y-gy[a];if(dx*dx+dy*dy==TOUCH[s][gs[a]])t=1;else for(int c=0;c<nb;c++){int pa=gy[a]*W+gx[a];if((B[c][0]==pa&&B[c][1]==q)||(B[c][1]==pa&&B[c][0]==q))t=1;}}
          if(!t||!legal(x,y,s,gx,gy,gs,N))continue;u16 c=q*3+s;if(!hadd(h0^Z[c]))continue;states++;
          St S=cur[i];S.p[d]=c;int g2x[32],g2y[32],g2s[32];double w2[32];int e=eval(S.p,d+1,g2x,g2y,g2s,w2);if(e<0)continue;
          if(e==nt){if(!nsol)first=S;nsol++;}if(nn>=CAP)return -1;nxt[nn++]=S;}}}
    if(nsol)return d+1;St*t=cur;cur=nxt;nxt=t;nc=nn;if(!nc)return 0;}
  return 0;}
// profils : largeur, hauteur, moteurs, cibles, chats, courroies, roues min, max, sens imposés, % axes manquants
static const int PR[8][10]={{5,6,1,1,0,0,2,3,0,0},{5,6,1,2,0,0,3,4,1,0},{5,7,1,2,1,0,3,5,1,8},{6,7,1,2,2,0,4,6,1,10},{6,8,1,2,1,1,4,6,1,12},{6,8,2,3,2,0,4,6,1,12},{7,8,1,3,2,1,5,7,1,14},{7,9,2,3,3,1,5,7,1,14}};
int main(int c,char**v){int pr=atoi(v[1]),want=atoi(v[3]);rs=88172645463325252ULL^((u64)atoi(v[2])*2654435761ULL+pr*7919);for(int i=0;i<20;i++)R();for(int i=0;i<240;i++)Z[i]=((u64)(R()*4294967296.0)<<32)^(u64)(R()*4294967296.0);
  cur=malloc(sizeof(St)*CAP);nxt=malloc(sizeof(St)*CAP);hs=malloc(sizeof(u64)*HN);const int*P=PR[pr];int got=0;
  while(got<want){W=P[0];H=P[1];nf=nb=0;int ok=1;for(int i=0;i<W*H;i++)peg[i]=RI(100)>=P[9];
    int gx[32],gy[32],gs[32];
    for(int t=0;t<3&&ok;t++)for(int k=0;k<P[2+t]&&ok;k++){ok=0;for(int tr=0;tr<60;tr++){int s=t==0?0:t==2?RI(2):(RI(10)<5?0:RI(10)<7?1:2),x=RI(W),y=RI(H);if(!legal(x,y,s,gx,gy,gs,nf))continue;int near=0;
          for(int i=0;i<nf;i++){int dx=x-gx[i],dy=y-gy[i],d2=dx*dx+dy*dy;if(d2==TOUCH[s][gs[i]]||d2<(t==1?7:4))near=1;}if(near)continue;
          int d=t==0?(k?-F[0].d:(R()<.5?1:-1)):t==1&&P[8]?(R()<.5?1:-1):0;F[nf]=(Fix){t,x,y,s,d};gx[nf]=x;gy[nf]=y;gs[nf]=s;nf++;ok=1;break;}}
    if(!ok)continue;
    for(int i=0;i<nf;i++)peg[F[i].y*W+F[i].x]=0;
    for(int k=0;k<P[5];k++){ok=0;for(int tr=0;tr<80;tr++){int a=RI(W*H),b=RI(W*H),dx=a%W-b%W,dy=a/W-b/W,d2=dx*dx+dy*dy;if(d2<8||d2>26)continue;int bad=0;for(int i=0;i<nf;i++){int ax=a%W-F[i].x,ay=a/W-F[i].y,bx=b%W-F[i].x,by=b/W-F[i].y;if(ax*ax+ay*ay<MIN2[0][F[i].s]||bx*bx+by*by<MIN2[0][F[i].s])bad=1;}if(bad)continue;peg[a]=peg[b]=1;B[nb][0]=a;B[nb][1]=b;nb++;ok=1;break;}if(!ok)break;}
    if(!ok)continue;
    stock[0]=3+RI(4);stock[1]=pr?1+RI(3):RI(2);stock[2]=pr?RI(3):RI(2);
    int d=solve(P[7],P[3]);if(d<P[6]||nsol>(d<=3?6:14))continue;
    // la courroie doit servir : sans elle, il faut plus de roues (ou c'est impossible)
    long st=states;int ns=nsol;St f=first;
    if(P[5]){int k=nb;nb=0;int e=solve(d,P[3]);nb=k;if(e>0)continue;}
    // les sens et les chats doivent compter : la solution la plus courte sans eux est plus courte, ou bien elle est fausse dans la plupart des cas
    int us[3]={0,0,0};for(int i=0;i<d;i++)us[f.p[i]%3]++;if(pr>=2&&us[1]+us[2]==0)continue;
    int sk[3];for(int s=0;s<3;s++){sk[s]=us[s]+(R()<(s?.35:.75)?1:0);}if(sk[0]+sk[1]+sk[2]<d+(pr?1:0))sk[RI(3)]++;
    printf("%ld\t[%d,%d,[",st,W,H);for(int i=0;i<nf;i++)printf("%s[%d,%d,%d,%d,%d]",i?",":"",F[i].type,F[i].x,F[i].y,F[i].s,F[i].d);printf("],[");for(int i=0;i<nb;i++)printf("%s[%d,%d]",i?",":"",B[i][0],B[i][1]);
    printf("],\"");for(int i=0;i<W*H;i++)putchar(peg[i]?'1':'0');printf("\",[%d,%d,%d],%d,[",sk[0],sk[1],sk[2],d);for(int i=0;i<d;i++)printf("%s[%d,%d]",i?",":"",f.p[i]/3,f.p[i]%3);printf("]]\t%d\n",ns);fflush(stdout);got++;}
  return 0;}
