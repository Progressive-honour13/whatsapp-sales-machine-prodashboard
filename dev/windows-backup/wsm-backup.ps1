# WSM Pro: backs up the live database, proves the backup restores, and rehearses the upgrade on that private copy.
# It only READS the live database. The password is typed here, is never shown, saved or sent anywhere except to Supabase.
param(
 [string]$DbHost='aws-0-eu-west-1.pooler.supabase.com',[int]$DbPort=5432,[string]$DbUser='postgres.vndfyhnhkntyvnnyarpp',[string]$DbName='postgres',
 [string]$SslMode='require',[string]$PgBin='',[string]$OutRoot=(Join-Path $HOME 'WSM Pro backups'))
$ErrorActionPreference='Stop'; $here=$PSScriptRoot
$onWindows=($env:OS -eq 'Windows_NT'); $exe=''; if($onWindows){$exe='.exe'}
function Say($t,$c='White'){Write-Host $t -ForegroundColor $c}
function Run($name,[string[]]$a){ & (Join-Path $PgBin ($name+$exe)) @a; if($LASTEXITCODE -ne 0){throw "$name stopped with an error (see the lines above)."} }
function Plain($s){$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s);try{[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}}
function Text($path,$lines){[IO.File]::WriteAllText($path,((@($lines) -join "`n")+"`n"),(New-Object Text.UTF8Encoding($false)))}
function Live {$env:PGHOST=$DbHost;$env:PGPORT="$DbPort";$env:PGUSER=$DbUser;$env:PGDATABASE=$DbName;$env:PGSSLMODE=$SslMode;$env:PGPASSWORD=$script:livePw;$env:PGOPTIONS=$null}
function Copy_ {$env:PGHOST='127.0.0.1';$env:PGPORT="$script:port";$env:PGUSER='postgres';$env:PGDATABASE='postgres';$env:PGSSLMODE='disable';$env:PGPASSWORD=$script:copyPw}
function Sql($file){Run 'psql' @('-X','-A','-t','-q','-v','ON_ERROR_STOP=1','-f',$file)}
function Same($a,$b){(@($a) -join "`n") -ceq (@($b) -join "`n")}
$env:PGCLIENTENCODING='UTF8';$env:PGTZ='UTC';$env:PGDATESTYLE='ISO';$env:PGCONNECT_TIMEOUT='20'
$work=$null;$data=$null;$started=$false;$script:livePw=$null;$failed=$true
try{
 Say 'WSM PRO BACKUP' Cyan
 Say 'This reads your live database. It cannot change it.'
 if(-not $PgBin){ foreach($v in 19,18,17){ $p="C:\Program Files\PostgreSQL\$v\bin"; if(Test-Path (Join-Path $p 'pg_dump.exe')){$PgBin=$p;break} } }
 if(-not $PgBin){ throw 'PostgreSQL 17 is not installed. Install it free from https://www.postgresql.org/download/windows/ (choose version 17), then start this again.' }
 $sec=Read-Host 'Type your Supabase DATABASE password and press Enter (only stars are shown)' -AsSecureString
 $script:livePw=Plain $sec; if(-not $script:livePw){throw 'No password was typed.'}
 $work=Join-Path ([IO.Path]::GetTempPath()) ('wsm-'+[guid]::NewGuid().ToString('N')); [void](New-Item -ItemType Directory $work)
 $out=Join-Path $OutRoot (Get-Date -Format 'yyyy-MM-dd HHmmss'); [void](New-Item -ItemType Directory -Force $out)
 $counts=Join-Path $here 'counts.sql';$rights=Join-Path $here 'rights.sql'

 Say "`n1 of 4  Copying the database" Cyan
 Live; $env:PGOPTIONS=$null
 Run 'pg_dump' @('--format=custom','--no-owner','--schema=public',"--file=$(Join-Path $out 'public.dump')")
 Run 'pg_dump' @('--format=custom','--no-owner','--no-acl','--table=auth.users','--table=auth.identities',"--file=$(Join-Path $out 'accounts.dump')")
 $c1=@(Sql $counts);$r1=@(Sql $rights)
 $env:PGPASSWORD=$null;$script:livePw=$null
 Text (Join-Path $out 'counts.txt') $c1; Text (Join-Path $out 'rights.txt') $r1
 $sums=foreach($f in 'public.dump','accounts.dump','counts.txt','rights.txt'){(Get-FileHash (Join-Path $out $f) -Algorithm SHA256).Hash.ToLower()+'  '+$f}
 Text (Join-Path $out 'SHA256SUMS') $sums
 Say 'Backup written.' Green

 Say "`n2 of 4  Restoring it into a private database on this computer" Cyan
 $script:port=Get-Random -Minimum 52000 -Maximum 58000; $script:copyPw=[guid]::NewGuid().ToString('N')
 $data=Join-Path $work 'db'; $pwf=Join-Path $work 'p'; Text $pwf $script:copyPw
 [void](Run 'initdb' @('-D',$data,'-U','postgres','-A','scram-sha-256',"--pwfile=$pwf",'--encoding=UTF8','--locale=C','--no-sync'))
 Remove-Item $pwf
 Add-Content (Join-Path $data 'postgresql.conf') "`nport=$($script:port)`nlisten_addresses='127.0.0.1'`nunix_socket_directories=''`nfsync=off`n" -Encoding ASCII
 if($onWindows){ # started on its own, because a program started inside this window would keep the window waiting
  $q='"';$p=Start-Process -FilePath (Join-Path $PgBin 'pg_ctl.exe') -ArgumentList ("-D $q$data$q -l $q$(Join-Path $work 'log.txt')$q -w -s start") -WindowStyle Hidden -PassThru; $null=$p.Handle; $started=$true
  if(-not $p.WaitForExit(60000) -or $p.ExitCode -ne 0){throw 'The private database did not start.'}
 }else{ Run 'pg_ctl' @('-D',$data,'-l',(Join-Path $work 'log.txt'),'-w','-s','start'); $started=$true }
 Copy_; Sql (Join-Path $here 'prepare.sql')
 Run 'pg_restore' @('--dbname=postgres','--no-owner','--exit-on-error','--section=pre-data','--section=data',(Join-Path $out 'accounts.dump'))
 $k=Join-Path $work 'k.sql'; Text $k 'alter table auth.users add primary key(id);'; Sql $k
 $list=Join-Path $work 'list.txt'
 Text $list @(Run 'pg_restore' @('-l',(Join-Path $out 'public.dump')) | Where-Object {$_ -notmatch ' SCHEMA - public ' -and $_ -notmatch ' DEFAULT ACL '})
 Run 'pg_restore' @('--dbname=postgres','--no-owner','--exit-on-error',"--use-list=$list",(Join-Path $out 'public.dump'))

 Say "`n3 of 4  Comparing every record and every access right" Cyan
 $c2=@(Sql $counts);$r2=@(Sql $rights)
 $okRecords=Same $c1 $c2; $okRights=Same $r1 $r2
 if(-not $okRecords){Say 'These lines differ (table, rows, checksum):' Yellow; Compare-Object $c1 $c2 | ForEach-Object {Say ($_.SideIndicator+' '+$_.InputObject)}}
 if(-not $okRights){Say 'These access rights differ:' Yellow; Compare-Object $r1 $r2 | Select-Object -First 10 | ForEach-Object {Say ($_.SideIndicator+' '+$_.InputObject)}}
 if(-not($okRecords -and $okRights)){throw 'The restored copy is not identical. Do not upgrade. Send Claude the lines above; they hold no customer details.'}
 Say 'RESTORE VERIFIED: every record and every access right is the same.' Green

 Say "`n4 of 4  Rehearsing the 18 upgrade steps on the private copy" Cyan
 Sql (Join-Path $here 'snapshot-before.sql')
 $steps=@(Get-ChildItem (Join-Path $here 'migrations') -Filter *.sql | Sort-Object Name); if($steps.Count -ne 18){throw "Expected 18 step files, found $($steps.Count)."}
 $n=0; foreach($s in $steps){Sql $s.FullName|Out-Null;$n++;Say ("  step {0,2}  {1}  ok" -f $n,$s.BaseName)}
 $diff=@(Sql (Join-Path $here 'snapshot-after.sql') | Where-Object {$_})
 if($diff.Count){Say ('Records changed in: '+($diff -join ', ')) Yellow; throw 'The upgrade changed existing records. Do not upgrade. Tell Claude the table names above.'}
 Say 'UPGRADE REHEARSED: 18 of 18 steps worked and every existing record is unchanged.' Green

 $total=@($c1|ForEach-Object{$p=$_ -split ' ';"$($p[0]) $($p[1])"})
 $res=@('WSM PRO BACKUP RESULT',"date: $((Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm')) UTC","project: $($DbUser -replace '^postgres\.','')",'RESTORE VERIFIED','UPGRADE REHEARSED 18 of 18, records unchanged',"backup checksum: $((($sums[0]) -split ' ')[0])",'rows: '+($total -join ', '))
 Text (Join-Path $out 'RESULT - safe to share.txt') $res
 Say "`n$($res -join "`n")"
 Say "`nFinished. Your backup is in:`n$out" Green
 Say 'It holds customer data. Keep a copy on a private USB drive. Never upload or share it. Only the file called RESULT is safe to share.' Yellow
 $failed=$false
}catch{ Say "`nSTOPPED: $($_.Exception.Message)" Red; Say 'Nothing on the live database was changed.' }
finally{
 $env:PGPASSWORD=$null;$script:livePw=$null
 if($started){try{& (Join-Path $PgBin ('pg_ctl'+$exe)) -D $data -m immediate -w -s stop}catch{}}
 if($work -and (Test-Path $work)){for($i=0;$i -lt 5;$i++){try{Remove-Item -Recurse -Force $work;break}catch{Start-Sleep 1}};if(Test-Path $work){Say "Please delete this folder yourself: $work" Yellow}}
}
if($failed){exit 1}
