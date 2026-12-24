package nl.mikem.murart;
import java.util.concurrent.*;
public class T{ public static void main(String[] a) throws Exception{
Sync.test=(java.net.Inet4Address)java.net.InetAddress.getByName("127.0.0.1"); System.out.println("адрес "+Sync.own()); Sync s=new Sync(); final CountDownLatch l=new CountDownLatch(2);
 String c=s.host("{\"A\":\"Бася\"}",new Sync.Done(){public void on(boolean ok,String t){System.out.println("первое получило "+ok+" "+t);l.countDown();}});
 System.out.println("код "+c); if(c.isEmpty())return;
 final CountDownLatch w=new CountDownLatch(1); String bad=c.substring(0,3)+(c.endsWith("00")?"01":"00");
 Sync.join(bad,"{}",new Sync.Done(){public void on(boolean ok,String t){System.out.println("неверный код "+ok);w.countDown();}}); w.await();
 Sync.join(c,"{\"B\":\"Женечка\"}",new Sync.Done(){public void on(boolean ok,String t){System.out.println("второе получило "+ok+" "+t);l.countDown();}});
 System.out.println(l.await(5,TimeUnit.SECONDS)?"перенос работает":"ТАЙМАУТ"); } }
