package nl.mikem.murart;
import java.io.*;
/** Настоящий сервер игры для проверки на компьютере: команды со стандартного ввода, события на вывод. */
public class D { public static void main(String[] a) throws Exception {
  Sync.test=(java.net.Inet4Address)java.net.InetAddress.getByName("127.0.0.1"); final String dir=a[0]; final PrintStream out=new PrintStream(System.out,true,"UTF-8");
  Duel d=new Duel(new Duel.Files(){public InputStream open(String p) throws IOException{return new FileInputStream(dir+"/"+p);}},new Duel.Ui(){public void on(String id,String j){synchronized(out){out.println("E\t"+id+"\t"+j);}}});
  BufferedReader in=new BufferedReader(new InputStreamReader(System.in,"UTF-8")); String l;
  while((l=in.readLine())!=null){String[] p=l.split("\t",3);
    if(p[0].equals("open")){String r=d.open();synchronized(out){out.println("O\t"+r);}}else if(p[0].equals("push"))d.push(p[1],p[2]);else if(p[0].equals("drop"))d.drop(p[1]);else if(p[0].equals("close"))d.close();} System.exit(0);}}
