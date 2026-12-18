package app.dayframe.widgets;
import android.app.job.*;
import android.content.*;
import android.os.Handler;
import android.os.Looper;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
import org.json.*;
public class Fetch extends JobService {
 static final ExecutorService io=Executors.newSingleThreadExecutor();
 static void periodic(Context c){
  c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(72,new ComponentName(c,Fetch.class))
   .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60000L).setPersisted(true).build());
 }
 interface Callback {void finish(String result);}
 static void sync(Context context,String code,Callback callback){
  Context c=context.getApplicationContext();
  String old=Today.prefs(c).getString("token","");
  io.execute(()->{
   String result="Cannot refresh. Check your connection.",items=null;
   HttpURLConnection conn=null;
   try{
    conn=(HttpURLConnection)new URL(Today.HOME+"api/google?action=feed").openConnection();
    conn.setConnectTimeout(12000);conn.setReadTimeout(12000);conn.setInstanceFollowRedirects(false);
    conn.setDoOutput(true);conn.setRequestMethod("POST");conn.setRequestProperty("Content-Type","application/json");
    try(OutputStream out=conn.getOutputStream()){out.write(new JSONObject().put("token",code).toString().getBytes("UTF-8"));}
    if(conn.getResponseCode()==401)result="Pairing code expired. Pair again.";
    else try(BufferedReader in=new BufferedReader(new InputStreamReader(conn.getInputStream(),"UTF-8"))){
     StringBuilder b=new StringBuilder();String line;
     while((line=in.readLine())!=null)b.append(line);
     items=new JSONObject(b.toString()).getJSONArray("items").toString();
     result="Updated · "+Today.format(System.currentTimeMillis(),"h:mm a");
    }
   }catch(Exception ignored){}finally{if(conn!=null)conn.disconnect();}
   final String message=result,cache=items;
   new Handler(Looper.getMainLooper()).post(()->{
    SharedPreferences p=Today.prefs(c);
    if(old.equals(p.getString("token",""))){
     if(cache!=null)p.edit().putString("token",code).putString("items",cache).putString("status",message).apply();
     else if(message.startsWith("Pairing")&&old.equals(code))clear(c);
     Today.update(c,"");
    }
    callback.finish(message);
   });
  });
 }
 static void clear(Context c){
  Today.prefs(c).edit().clear().apply();
  c.getSystemService(JobScheduler.class).cancel(72);
  Today.update(c,"");
 }
 @Override public boolean onStartJob(JobParameters job){
  String token=Today.prefs(this).getString("token","");
  if(token.isEmpty())return false;
  sync(this,token,msg->jobFinished(job,false));return true;
 }
 @Override public boolean onStopJob(JobParameters job){return true;}
}
