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
 static void update(Context c,String cmd){
  SharedPreferences p=prefs(c);
  long now=System.currentTimeMillis();
  Calendar midnight=Calendar.getInstance();
  midnight.add(Calendar.DATE,1);midnight.set(Calendar.HOUR_OF_DAY,0);midnight.set(Calendar.MINUTE,0);midnight.set(Calendar.SECOND,0);midnight.set(Calendar.MILLISECOND,0);
  long next=midnight.getTimeInMillis();
  String current="Free time";
  RemoteViews agenda=new RemoteViews(pkg(c),R.layout.today);
  agenda.setTextViewText(R.id.day,"Today");
  agenda.setTextViewText(R.id.dateNumber,format(now,"d"));
  agenda.setTextViewText(R.id.weekday,format(now,"EEE").toUpperCase(Locale.getDefault()));
  Intent web=new Intent(Intent.ACTION_VIEW,Uri.parse(HOME));
  agenda.setOnClickPendingIntent(R.id.edit,PendingIntent.getActivity(c,1,web,PendingIntent.FLAG_IMMUTABLE));
  ArrayList<Timeline.Slot> slots=new ArrayList<>();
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
    int from=Timeline.minute(s),to=t>=midnight.getTimeInMillis()?1440:Timeline.minute(t);
    if(to>from)slots.add(new Timeline.Slot(from,to,item.getString("title"),item.optInt("color",-1),item.optBoolean("done")));
   }
  }catch(JSONException invalid){current="Refresh in Dayframe Widgets";}
  AppWidgetManager widgets=AppWidgetManager.getInstance(c);
  int[] todayIds=widgets.getAppWidgetIds(new ComponentName(c,Today.class));
  if(todayIds.length>0){
   int minute=Timeline.minute(now);
   int finished=0,total=0;
   for(Timeline.Slot slot:slots)if(slot.color!=16){total++;if(slot.done)finished++;}
   agenda.setTextViewText(R.id.summary,total==0?"Open schedule":finished+" of "+total+" finished");
   if(p.contains("token")){
    next=Math.min(next,now+300000L-now%300000L);
   }else agenda.setTextViewText(R.id.day,"Pair in Dayframe Widgets");
   agenda.setRemoteAdapter(R.id.agenda,Timeline.rows(c,slots,minute));
   // Jump only on first placement, upgrade or day change. Preserve manual scrolling on refresh.
   String key=format(now,"yyyyMMdd")+Arrays.toString(todayIds)+p.contains("token");
   if(!key.equals(p.getString("position",""))){
    agenda.setScrollPosition(R.id.agenda,Math.min(23,minute/60+1));
    p.edit().putString("position",key).apply();
   }
   widgets.updateAppWidget(todayIds,agenda);
  }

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
  pom.setTextViewText(R.id.mode,rest?"BREAK    /    5 MIN   ⇄":"FOCUS    /    25 MIN   ⇄");
  pom.setTextViewText(R.id.toggle,end!=0?"Pause":left<(rest?300000:1500000)?"Resume":"Start");
  pom.setTextColor(R.id.mode,rest?0xffabe8cd:0xffc9c7ff);
  pom.setImageViewResource(R.id.actionFill,rest?R.drawable.rest_button:R.drawable.focus_button);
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
