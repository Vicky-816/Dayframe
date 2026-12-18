package app.dayframe.widgets;

import android.content.Context;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.util.*;

final class Timeline {
 static final int DP=TypedValue.COMPLEX_UNIT_DIP;
 static final int[] FILL={R.drawable.tone0,R.drawable.tone1,R.drawable.tone2,R.drawable.tone3,R.drawable.tone4,R.drawable.tone5,R.drawable.tone6,R.drawable.tone7,R.drawable.tone8,R.drawable.tone9,R.drawable.tone10,R.drawable.tone11,R.drawable.tone12,R.drawable.tone13,R.drawable.tone14,R.drawable.tone15,R.drawable.tone16};
 static final int[] STRIPE={0xff538cef,0xff9668e6,0xffeea036,0xff38b480,0xff8192aa,0xffdc6a9a,0xffe76b57,0xff34a6ba,0xff38a8df,0xff8abc45,0xffd7ad21,0xfff47b40,0xffe85571,0xffc46be0,0xff747cf2,0xffb08564,0xff798493};
 static final int[] TEXT={0xffe1ecff,0xffede6ff,0xffffeaca,0xffd7f4e5,0xffe7ebef,0xfffce2ee,0xffffe3de,0xffd7f1f5,0xffdff3ff,0xffe8f6ce,0xfffff4bf,0xffffe0cc,0xffffdcdf,0xfff6dfff,0xffe1e3ff,0xffefe3d9,0xffbec7d6};
 static final String[] DEFAULTS={"DSA","Web Dev","College","Gym","Daily routine","Nam-Jap","YouTube","Project"};
 static final class Slot {
  int start,end,color,lane;
  String title;
  boolean done;
  Slot(int s,int e,String name,int index,boolean complete){
   start=s;end=e;title=name;done=complete;
   if(index<0||index>=FILL.length)index=Arrays.asList(DEFAULTS).indexOf(name);
   color=index>=0?index:Math.floorMod(name.hashCode(),8);
  }
 }
 static int minute(long ms){
  Calendar c=Calendar.getInstance();c.setTimeInMillis(ms);
  return c.get(Calendar.HOUR_OF_DAY)*60+c.get(Calendar.MINUTE);
 }
 static String time(int m){
  int h=m/60%24;
  return String.format(Locale.US,"%d:%02d %s",h%12==0?12:h%12,m%60,h<12?"AM":"PM");
 }
 static float y(int minutes){return 96f*minutes/60;}
 static void offset(RemoteViews v,int id,float top){
  v.setViewLayoutMargin(id,RemoteViews.MARGIN_TOP,top,DP);
 }
 static RemoteViews card(Context c,Slot s,int base){
  RemoteViews v=new RemoteViews(Today.pkg(c),R.layout.session);
  float height=y(s.end-s.start);
  offset(v,R.id.session,y(s.start-base)+1);
  v.setViewLayoutHeight(R.id.session,height-2,DP);
  v.setImageViewResource(R.id.fill,FILL[s.color]);
  v.setInt(R.id.stripe,"setBackgroundColor",STRIPE[s.color]);
  int minutes=s.end-s.start;
  String duration=(minutes>=60?minutes/60+"h ":"")+(minutes%60!=0?minutes%60+"m":"");
  String range=time(s.start)+" – "+time(s.end);
  if(s.color==16)v.setViewVisibility(R.id.stripe,View.GONE);
  v.setContentDescription(R.id.session,s.title+", "+range+(s.done?", finished":""));
  v.setTextViewText(R.id.title,(s.done?"✓ ":"")+s.title+(s.color==16?"  ·  "+duration:""));
  v.setTextColor(R.id.title,s.done?0xffadb4bd:TEXT[s.color]);
  v.setTextColor(R.id.when,TEXT[s.color]);
  v.setTextViewText(R.id.when,range+(s.color==16?"":"   ·   "+duration));
  v.setViewVisibility(R.id.when,height<50?View.GONE:View.VISIBLE);
  v.setTextViewTextSize(R.id.title,TypedValue.COMPLEX_UNIT_SP,height<28?12:14);
  offset(v,R.id.details,Math.max(0,Math.min(10,(height-(height<50?20:40))/2)));
  return v;
 }
 // Each hour is one scrollable row. Adjacent rows clip the same full-height
 // card at their boundaries, so a long session has a single title and shape.
 static RemoteViews.RemoteCollectionItems rows(Context c,List<Slot> slots,int minute){
  RemoteViews[] hours=new RemoteViews[24];
  RemoteViews.RemoteCollectionItems.Builder rows=new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true);
  for(int h=0;h<24;h++){
   RemoteViews row=hours[h]=new RemoteViews(Today.pkg(c),R.layout.item);
   row.removeAllViews(R.id.events);
   row.setTextViewText(R.id.hourLabel,time(60*h).replace(":00",""));
   boolean now=minute/60==h;
   row.setTextColor(R.id.hourLabel,now?0xffff938a:0xffa4abbb);
   row.setViewVisibility(R.id.now,now?View.VISIBLE:View.GONE);
   if(now)offset(row,R.id.now,Math.max(0,Math.min(89,y(minute%60)-3)));
  }
  slots.sort((a,b)->Integer.compare(a.start,b.start));
  for(int i=0;i<slots.size();){
   int first=i,start=slots.get(i).start,end=slots.get(i).end;
   ArrayList<Integer> ends=new ArrayList<>();
   while(i<slots.size()&&slots.get(i).start<end){
    Slot s=slots.get(i++);
    int lane=0;
    while(lane<ends.size()&&ends.get(lane)>s.start)lane++;
    if(lane==ends.size())ends.add(s.end);else ends.set(lane,s.end);
    s.lane=lane;
    end=Math.max(end,s.end);
   }
   for(int h=start/60;h*60<end;h++){
    int base=h*60;
    if(ends.size()==1){
     hours[h].addView(R.id.events,card(c,slots.get(first),base));
     continue;
    }
    RemoteViews group=new RemoteViews(Today.pkg(c),R.layout.lanes);
    for(int l=0;l<ends.size();l++){
     RemoteViews lane=new RemoteViews(Today.pkg(c),R.layout.lane);
     for(int j=first;j<i;j++){
      Slot s=slots.get(j);
      if(s.lane==l&&s.start<base+60&&s.end>base)lane.addView(R.id.lane,card(c,s,base));
     }
     group.addView(R.id.lanes,lane);
    }
    hours[h].addView(R.id.events,group);
   }
  }
  for(int h=0;h<24;h++)rows.addItem(h,hours[h]);
  return rows.build();
 }
}
