package app.dayframe.widgets;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.os.SystemClock;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

public class Today extends AppWidgetProvider {
 static final String HOME="https://dayframe-eta.vercel.app/";
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("dayframe",0);}
 static String format(long ms,String pattern){return new SimpleDateFormat(pattern,Locale.getDefault()).format(new Date(ms));}
 static PendingIntent action(Context c,String name){
  return PendingIntent.getBroadcast(c,0,new Intent(c,Today.class).setAction(name),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static void write(Context c,Class<?> provider,RemoteViews views){
  AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c,provider),views);
 }
 static String pkg(Context c){return c.getPackageName();}
 static RemoteViews row(Context c,String time,String title,boolean now){
  RemoteViews item=new RemoteViews(pkg(c),R.layout.item);
  item.setTextViewText(R.id.when,time);
  item.setTextViewText(R.id.title,title);
  item.setTextColor(R.id.title,now?0xffb9b8ff:0xfff7f7fc);
  return item;
 }
 static void update(Context c,String cmd){
  SharedPreferences p=prefs(c);
  long now=System.currentTimeMillis();
  Calendar midnight=Calendar.getInstance();
  midnight.add(Calendar.DATE,1);midnight.set(Calendar.HOUR_OF_DAY,0);midnight.set(Calendar.MINUTE,0);midnight.set(Calendar.SECOND,0);midnight.set(Calendar.MILLISECOND,0);
  long next=midnight.getTimeInMillis();
  String current="Free time";
  RemoteViews agenda=new RemoteViews(pkg(c),R.layout.today);
  agenda.setTextViewText(R.id.day,"Today · "+format(now,"EEE d MMM"));
  Intent web=new Intent(Intent.ACTION_VIEW,Uri.parse(HOME));
  agenda.setOnClickPendingIntent(R.id.edit,PendingIntent.getActivity(c,1,web,PendingIntent.FLAG_IMMUTABLE));
  RemoteViews.RemoteCollectionItems.Builder rows=new RemoteViews.RemoteCollectionItems.Builder();
  int n=0;
  try{
   JSONArray items=new JSONArray(p.getString("items","[]"));
   for(int i=0;i<items.length();i++){
    JSONObject item=items.getJSONObject(i);
    long s=item.getLong("start"),t=item.getLong("end");
    if(!format(s,"yyyyMMdd").equals(format(now,"yyyyMMdd")))continue;
    boolean active=s<=now&&now<t;
    if(active)current=item.getString("title");
    if(s>now)next=Math.min(next,s);
    if(t>now)next=Math.min(next,t);
    rows.addItem(n++,row(c,(active?"Now · ":"")+format(s,"h:mm a")+" – "+format(t,"h:mm a"),
      (item.optBoolean("done")?"✓ ":"")+item.getString("title"),active));
   }
  }catch(JSONException invalid){current="Refresh in Dayframe Widgets";}
  if(n==0)rows.addItem(0,row(c,"",p.contains("token")?"No sessions today":"Pair in Dayframe Widgets",false));
  agenda.setRemoteAdapter(R.id.agenda,rows.build());
  write(c,Today.class,agenda);

  long end=p.getLong("end",0);
  boolean rest=p.getBoolean("rest",false);
  long left=end>0?end-now:p.getLong("left",1500000);
  if(left<=0||"SWITCH".equals(cmd)){
   rest=!rest;left=rest?300000:1500000;end=0;
  }
  if("RESET".equals(cmd)){end=0;left=rest?300000:1500000;}
  if("TOGGLE".equals(cmd))end=end==0?now+left:0;
  p.edit().putLong("end",end).putLong("left",left).putBoolean("rest",rest).apply();
  RemoteViews pom=new RemoteViews(pkg(c),R.layout.pomodoro);
  pom.setTextViewText(R.id.current,current);
  pom.setTextViewText(R.id.mode,rest?"Break · 5 min   ⇄":"Focus · 25 min   ⇄");
  pom.setTextViewText(R.id.toggle,end==0?"Start":"Pause");
  pom.setChronometerCountDown(R.id.clock,true);
  pom.setChronometer(R.id.clock,SystemClock.elapsedRealtime()+left,null,end>0);
  if(end==0)pom.setTextViewText(R.id.clock,String.format(Locale.US,"%02d:%02d",left/60000,left/1000%60));
  pom.setOnClickPendingIntent(R.id.toggle,action(c,"TOGGLE"));
  pom.setOnClickPendingIntent(R.id.reset,action(c,"RESET"));
  pom.setOnClickPendingIntent(R.id.mode,action(c,"SWITCH"));
  write(c,Pomodoro.class,pom);
  if(end>0)next=Math.min(next,end);
  // Redraw only. No notifications or wake-up alarms.
  AlarmManager manager=c.getSystemService(AlarmManager.class);
  PendingIntent draw=action(c,"REDRAW");
  manager.cancel(draw);
  if(p.contains("token")||end>0)manager.set(AlarmManager.RTC,next,draw);
 }
 @Override public void onReceive(Context c,Intent i){update(c,i.getAction());}
}
