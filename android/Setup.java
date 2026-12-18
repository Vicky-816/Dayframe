package app.dayframe.widgets;
import android.app.*;
import android.os.*;
import android.widget.*;
import android.content.*;
import android.net.Uri;
import android.text.InputType;
import android.view.*;
public class Setup extends Activity {
 LinearLayout column;
 EditText input;
 TextView status;
 void text(String s,int size){
  TextView t=new TextView(this);t.setTextSize(size);t.setText(s);t.setPadding(0,20,0,24);column.addView(t);
 }
 void button(String s,View.OnClickListener action){
  Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setOnClickListener(action);column.addView(b);
 }
 @Override protected void onCreate(Bundle b){
  super.onCreate(b);
  ScrollView scroll=new ScrollView(this);
  column=new LinearLayout(this);column.setOrientation(LinearLayout.VERTICAL);
  int pad=(int)(24*getResources().getDisplayMetrics().density);
  column.setPadding(pad,2*pad,pad,pad);scroll.addView(column);setContentView(scroll);
  text("Dayframe Widgets",26);
  text("In Dayframe, open Settings → Android widgets. Enable widgets and copy the pairing code. Paste it below.",16);
  button("Open Dayframe",v->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Today.HOME))));
  input=new EditText(this);input.setHint("Private pairing code");input.setSingleLine(true);input.setSaveEnabled(false);
  input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);column.addView(input);
  status=new TextView(this);status.setText(Today.prefs(this).getString("status","Not paired"));column.addView(status);
  button("Pair or refresh now",v->{
   String raw=input.getText().toString().trim();
   String key=raw.isEmpty()?Today.prefs(this).getString("token",""):raw;
   if(!key.matches("[0-9a-f]{64}")){status.setText("Paste the code from Dayframe.");return;}
   input.setText("");status.setText("Refreshing…");v.setEnabled(false);
   Fetch.sync(this,key,msg->{if(msg.startsWith("Updated"))Fetch.periodic(this);status.setText(msg);v.setEnabled(true);});
  });
  text("Hold an empty space on your home screen. Choose Widgets → Dayframe Widgets. Resize Today to fill the page. Tap Focus or Break to switch intervals. The timer is silent.",16);
  text("Anyone viewing your home screen can see your schedule. Android refreshes it periodically. Reopen this app for an immediate refresh.",14);
  button("Clear this phone",v->{Fetch.clear(this);status.setText("Not paired");});
 }
}
