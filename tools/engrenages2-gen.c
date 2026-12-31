// Mondes 9 à 12 d'Engrenages : leviers, roues doubles et vitesses, cliquets. Même principe que engrenages-gen.c :
// machine tirée au hasard, résolue en largeur pour CHAQUE position des leviers, donc nombre de roues minimal prouvé.
// gcc -O3 -march=native -o /tmp/gen2 tools/engrenages2-gen.c -lm ; /tmp/gen2 <profil 0-10> <graine> <nombre> [secondes]   (assemblage : tools/engrenages2.sh)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <time.h>
#define MAXP 8
#define CAP 400000
typedef uint16_t u16;typedef uint64_t u64;
static u64 rs;static double R(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (rs>>11)/9007199254740992.0;}static int RI(int n){return (int)(R()*n);}
// tailles : 0 petite, 1 moyenne, 2 grande, 3 double (petite au-dessus d'une moyenne, sur le même axe)
static const int TOUCH[3][3]={{1,2,4},{2,4,-1},{4,-1,9}},MIN2[4][4]={{1,2,4,1},{2,4,6,2},{4,6,9,4},{1,2,4,4}};
static const double T[3]={8,16,24};
// types : 0 moteur, 1 automate (v : 1 lent, 2 rapide), 2 chat, 4 roue débrayable, 5 levier, 6 cliquet
typedef struct{int type,x,y,s,d,v;}Fix;
typedef struct{int f,init,n,t[4],m[4];}Lev;
static int W,H,nf,nb,nl,neutral,peg[80],B[4][2],stock[4],pos[4];static Fix F[20];static Lev LV[4];static u64 Z[80*4];
typedef struct{u16 p[MAXP];}St;
static St *cur,*nxt;static u64 *hs;static const int HN=1<<20;
static int in(int x,int y,int s){int m=s?1:0;return x>=m&&y>=m&&x<W-m&&y<H-m;}
static int apart(int s,int t,int d2){return d2>=MIN2[s][t]&&!(d2==5&&(s==3&&t==2||s==2&&t==3));}
// rapport de vitesse b/a si les dents se touchent, 0 sinon
static double ratio(int sa,int sb,int d2){int a0=sa==3?0:sa,a1=sa==3?1:sa,b0=sb==3?0:sb,b1=sb==3?1:sb;for(int a=a0;a<=a1;a++)for(int b=b0;b<=b1;b++)if(d2==TOUCH[a][b])return -T[a]/T[b];return 0;}
static int on[20],dir[20];
static void levers(){for(int i=0;i<nf;i++){on[i]=F[i].type!=5;dir[i]=F[i].d;}for(int l=0;l<nl;l++)for(int k=0;k<LV[l].n;k++){int t=LV[l].t[k];if(F[t].type==0){if(pos[l])dir[t]=-dir[t];}else on[t]=pos[l]==LV[l].m[k];}}
static int eval(const u16*p,int n,int*gx,int*gy,int*gs,double*w){int N=nf+n;for(int i=0;i<nf;i++){gx[i]=F[i].x;gy[i]=F[i].y;gs[i]=F[i].s;w[i]=0;}
  for(int i=0;i<n;i++){int q=p[i]/4;gx[nf+i]=q%W;gy[nf+i]=q/W;gs[nf+i]=p[i]%4;w[nf+i]=0;}
  int Q[40],qn=0;for(int i=0;i<nf;i++)if(F[i].type==0){w[i]=dir[i]*8/T[F[i].s];Q[qn++]=i;}
  for(int q=0;q<qn;q++){int a=Q[q];if(a<nf){Fix*f=F+a;if(f->type==2)return -1;if(f->type==6&&!neutral&&f->d*w[a]<0)return -1;
      if(f->type==1){if(f->d&&f->d*w[a]<0)return -1;double v=fabs(w[a])*T[f->s]/8;if(f->v==1&&v>.51||f->v==2&&v<1.99)return -1;}}
    for(int b=0;b<N;b++){if(b==a||b<nf&&!on[b])continue;int dx=gx[a]-gx[b],dy=gy[a]-gy[b],d2=dx*dx+dy*dy;double k=ratio(gs[a],gs[b],d2);
      if(k==0){int pa=gy[a]*W+gx[a],pb=gy[b]*W+gx[b],h=0;for(int c=0;c<nb;c++)if((B[c][0]==pa&&B[c][1]==pb)||(B[c][1]==pa&&B[c][0]==pb))h=1;if(!h)continue;k=1;}
      double v=w[a]*k;if(w[b]!=0){if(fabs(w[b]-v)>1e-9)return -1;}else{w[b]=v;Q[qn++]=b;}}}
  int t=0;for(int i=0;i<nf;i++)if(F[i].type==1&&w[i]!=0)t++;return t;}
static int legal(int x,int y,int s,const int*gx,const int*gy,const int*gs,int N){if(!in(x,y,s))return 0;for(int i=0;i<N;i++){int dx=x-gx[i],dy=y-gy[i];if(!apart(s,gs[i],dx*dx+dy*dy))return 0;}return 1;}
static int hadd(u64 h){if(!h)h=1;int i=h&(HN-1);while(hs[i]){if(hs[i]==h)return 0;i=(i+1)&(HN-1);}hs[i]=h;return 1;}
static int nsol;static St first;
// nombre minimal de roues pour les positions actuelles des leviers ; 0 : impossible en maxd roues ; -1 : trop grand
static int solve(int maxd,int nt){int nc=1;memset(cur,0,sizeof(St));int gx[40],gy[40],gs[40];double w[40];levers();if(eval(cur->p,0,gx,gy,gs,w)!=0)return -1;
  for(int d=0;d<maxd;d++){int nn=0;nsol=0;memset(hs,0,sizeof(u64)*HN);
    for(int i=0;i<nc;i++){u16*p=cur[i].p;eval(p,d,gx,gy,gs,w);int N=nf+d,use[4]={0};for(int k=0;k<d;k++)use[p[k]%4]++;u64 h0=0;for(int k=0;k<d;k++)h0^=Z[p[k]];
      for(int s=0;s<4;s++){if(use[s]>=stock[s])continue;for(int q=0;q<W*H;q++){if(!peg[q])continue;int x=q%W,y=q/W,t=0;
          for(int a=0;a<N&&!t;a++)if(w[a]!=0){int dx=x-gx[a],dy=y-gy[a];if(ratio(s,gs[a],dx*dx+dy*dy)!=0)t=1;else for(int c=0;c<nb;c++){int pa=gy[a]*W+gx[a];if((B[c][0]==pa&&B[c][1]==q)||(B[c][1]==pa&&B[c][0]==q))t=1;}}
          if(!t||!legal(x,y,s,gx,gy,gs,N))continue;u16 c=q*4+s;if(!hadd(h0^Z[c]))continue;
          St S=cur[i];S.p[d]=c;int g2x[40],g2y[40],g2s[40];double w2[40];int e=eval(S.p,d+1,g2x,g2y,g2s,w2);if(e<0)continue;
          if(e==nt){if(!nsol)first=S;nsol++;}if(nn>=CAP)return -1;nxt[nn++]=S;}}}
    if(nsol)return d+1;St*t=cur;cur=nxt;nxt=t;nc=nn;if(!nc)return 0;}
  return 0;}
// largeur, hauteur, moteurs, automates, chats, courroies, débrayables, cliquets, leviers, roues doubles, automates à vitesse, min, max, % axes manquants, un levier peut inverser un moteur
static const int PR[11][15]={{5,6,1,1,0,0,0,0,1,0,0,2,3,0,1},{5,7,1,2,1,0,1,0,1,0,0,3,4,0,0},{6,7,1,2,1,0,2,0,2,0,0,3,5,6,1},
  {5,6,1,1,0,0,0,0,0,1,1,2,3,0,0},{6,7,1,2,1,0,0,0,0,1,1,3,5,0,0},{6,7,1,3,1,0,0,0,0,2,2,4,5,4,0},
  {5,6,1,1,0,0,0,1,0,0,0,2,3,0,0},{6,7,1,2,1,0,0,2,0,0,0,3,5,4,0},{6,8,2,2,1,0,1,2,1,0,0,4,5,6,1},
  {6,8,1,2,1,0,1,1,1,1,1,4,5,6,1},{7,8,2,3,2,1,1,1,2,1,1,4,6,6,1}};
int main(int c,char**v){int pr=atoi(v[1]),want=atoi(v[3]);double lim=c>4?atof(v[4]):1e9;rs=88172645463325252ULL^((u64)atoi(v[2])*2654435761ULL+pr*7919);for(int i=0;i<20;i++)R();for(int i=0;i<320;i++)Z[i]=((u64)(R()*4294967296.0)<<32)^(u64)(R()*4294967296.0);
  cur=malloc(sizeof(St)*CAP);nxt=malloc(sizeof(St)*CAP);hs=malloc(sizeof(u64)*HN);const int*P=PR[pr];int got=0;time_t t0=time(0);
  while(got<want&&difftime(time(0),t0)<lim){W=P[0];H=P[1];nf=nb=nl=neutral=0;int ok=1,gx[40],gy[40],gs[40];for(int i=0;i<W*H;i++)peg[i]=RI(100)>=P[13];
    const int TY[5]={0,1,2,4,6},CT[5]={P[2],P[3],P[4],P[6],P[7]};
    for(int k5=0;k5<5&&ok;k5++)for(int k=0;k<CT[k5]&&ok;k++){int t=TY[k5];ok=0;for(int tr=0;tr<60;tr++){int s=t==0?0:t==1?(RI(10)<5?0:RI(10)<7?1:2):RI(2),x=RI(W),y=RI(H);if(!legal(x,y,s,gx,gy,gs,nf))continue;int near=0;
          for(int i=0;i<nf;i++){int dx=x-gx[i],dy=y-gy[i],d2=dx*dx+dy*dy;if(ratio(s,gs[i],d2)!=0||d2<(t==1?7:4))near=1;}if(near)continue;
          int d=t==0?(k?-F[0].d:(R()<.5?1:-1)):t==1?(R()<.5?1:-1):t==6?(R()<.5?1:-1):0,sp=t==1&&k<P[10]?1+RI(2):0;if(sp&&R()<.4)d=0;
          F[nf]=(Fix){t,x,y,s,d,sp};gx[nf]=x;gy[nf]=y;gs[nf]=s;nf++;ok=1;break;}}
    if(!ok)continue;
    // leviers : chacun commande au moins une roue ; chaque roue débrayable a son levier
    nl=P[8];int nw=nf;for(int l=0;l<nl;l++)LV[l].n=0;
    if(nl){int tg[8],nt=0;for(int i=0;i<nw;i++)if(F[i].type==4||F[i].type==0&&P[14]&&(P[6]==0||R()<.45))tg[nt++]=i;if(nt<nl)continue;for(int i=nt-1;i>0;i--){int j=RI(i+1),q=tg[i];tg[i]=tg[j];tg[j]=q;}
      for(int i=0;i<nt;i++){Lev*L=LV+(i<nl?i:RI(nl));if(L->n>=3){ok=0;break;}L->t[L->n]=tg[i];L->m[L->n++]=RI(2);}if(!ok)continue;
      for(int l=0;l<nl&&ok;l++){ok=0;for(int tr=0;tr<80;tr++){int x=RI(W),y=RI(H);if(R()<.7&&x&&y&&x<W-1&&y<H-1)continue;if(!legal(x,y,0,gx,gy,gs,nf))continue;F[nf]=(Fix){5,x,y,0,0,0};gx[nf]=x;gy[nf]=y;gs[nf]=0;LV[l].f=nf++;ok=1;break;}}
      if(!ok)continue;}
    for(int i=0;i<nf;i++)peg[F[i].y*W+F[i].x]=0;
    for(int k=0;k<P[5];k++){ok=0;for(int tr=0;tr<80;tr++){int a=RI(W*H),b=RI(W*H),dx=a%W-b%W,dy=a/W-b/W,d2=dx*dx+dy*dy;if(d2<8||d2>26)continue;int bad=0;for(int i=0;i<nf;i++){int ax=a%W-F[i].x,ay=a/W-F[i].y,bx=b%W-F[i].x,by=b/W-F[i].y;if(!apart(0,F[i].s,ax*ax+ay*ay)||!apart(0,F[i].s,bx*bx+by*by))bad=1;}if(bad)continue;peg[a]=peg[b]=1;B[nb][0]=a;B[nb][1]=b;nb++;ok=1;break;}if(!ok)break;}
    if(!ok)continue;
    stock[0]=3+RI(3);stock[1]=1+RI(3);stock[2]=RI(3);stock[3]=P[9]?1+RI(P[9]):0;
    // toutes les positions des leviers
    int best=99,bc=0,ns=0,D[16],nc=1<<nl;St f;for(int q=0;q<nc&&ok;q++){for(int l=0;l<nl;l++)pos[l]=q>>l&1;D[q]=solve(best<99?best:P[12],P[3]);if(D[q]<0)ok=0;else if(D[q]&&D[q]<best){best=D[q];bc=q;ns=nsol;f=first;}else if(D[q]==best)ns+=nsol;}
    if(!ok||best<P[11]||best>P[12]||ns>(best<=3?6:14))continue;
    // la position de départ ne doit pas permettre le minimum : le levier sert
    if(nl){int C[16],n=0;for(int q=0;q<nc;q++)if(!D[q]||D[q]>best)C[n++]=q;if(!n)continue;int q=C[RI(n)];for(int l=0;l<nl;l++)LV[l].init=q>>l&1;
      // chaque levier compte : aucune solution minimale avec l'autre position d'un levier quelconque
      int all=1;for(int l=0;l<nl;l++)if(D[bc^1<<l]==best)all=0;if(!all&&nl>1&&R()<.8)continue;}
    // les cliquets comptent : sans eux, il y aurait plus de solutions, ou une plus courte
    if(P[7]){int m=0,e=99;neutral=1;for(int q=0;q<nc;q++){for(int l=0;l<nl;l++)pos[l]=q>>l&1;int k=solve(best,P[3]);if(k<0){e=0;break;}if(k&&k<e){e=k;m=nsol;}else if(k==e)m+=nsol;}neutral=0;if(e==best&&m<=ns)continue;}
    int us[4]={0};for(int i=0;i<best;i++)us[f.p[i]%4]++;if(P[9]&&!us[3]&&!(P[5]&&R()<.3))continue;if(best>2&&us[1]+us[2]+us[3]==0&&R()<.7)continue;
    int sk[4];for(int s=0;s<4;s++)sk[s]=us[s]+(s<3&&R()<(s?.35:.75)?1:0);if(sk[0]+sk[1]+sk[2]+sk[3]<best+1)sk[RI(3)]++;
    // la réserve finale est différente de celle du calcul : on refait la preuve avec elle
    memcpy(stock,sk,sizeof sk);int mn=99,mc=0;for(int q=0;q<nc;q++){for(int l=0;l<nl;l++)pos[l]=q>>l&1;int k=solve(best,P[3]);if(k<0){mn=0;break;}if(k&&k<mn){mn=k;mc=q;f=first;}}if(mn!=best)continue;
    if(nl){int q=0;for(int l=0;l<nl;l++)q|=LV[l].init<<l;if(q==mc)continue;}
    printf("%d\t[%d,%d,[",best,W,H);for(int i=0;i<nf;i++){printf("%s[%d,%d,%d,%d,%d",i?",":"",F[i].type,F[i].x,F[i].y,F[i].s,F[i].d);if(F[i].v)printf(",%d",F[i].v);putchar(']');}printf("],[");for(int i=0;i<nb;i++)printf("%s[%d,%d]",i?",":"",B[i][0],B[i][1]);
    printf("],\"");for(int i=0;i<W*H;i++)putchar(peg[i]?'1':'0');printf("\",[%d,%d,%d",sk[0],sk[1],sk[2]);if(P[9])printf(",%d",sk[3]);printf("],%d,[",best);for(int i=0;i<best;i++)printf("%s[%d,%d]",i?",":"",f.p[i]/4,f.p[i]%4);printf("],[");
    for(int l=0;l<nl;l++){printf("%s[%d,%d,[",l?",":"",LV[l].f,LV[l].init);for(int k=0;k<LV[l].n;k++)printf("%s[%d,%d]",k?",":"",LV[l].t[k],F[LV[l].t[k]].type?LV[l].m[k]:0);printf("],%d]",mc>>l&1);}
    printf("]]\t%d\n",ns);fflush(stdout);got++;}
  return 0;}
