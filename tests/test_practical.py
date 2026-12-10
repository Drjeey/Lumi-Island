import json
import tempfile
import unittest
from datetime import datetime,timedelta
from pathlib import Path
from unittest.mock import patch

from lumi.config import BASE_DIR
from lumi.practical import PracticalStore,calculate,convert,launch_target
from lumi.reminders import Reminders


class PracticalTests(unittest.TestCase):
    def test_arithmetic_is_bounded_and_never_executes_python(self):
        self.assertEqual('810',calculate('18% of 4500'))
        self.assertEqual('14',calculate('2*(3+4)'))
        for source in ('__import__("os").getcwd()','[x for x in range(20)]','9**9999999','1/0','2**-9999999'):
            with self.assertRaises((ValueError,SyntaxError,ZeroDivisionError)):calculate(source)

    def test_unit_conversion_and_explicit_online_currency(self):
        self.assertEqual('0 c',convert('32 f to c'))
        self.assertEqual('1000 m',convert('1 km to m'))
        with self.assertRaises(ValueError):convert('250 USD to KES')
        response=unittest.mock.MagicMock()
        response.__enter__.return_value.read.return_value=json.dumps([{'rate':130,'date':'2026-12-07'}]).encode()
        with patch('lumi.practical.urlopen',return_value=response) as fetch:
            answer=convert('250 USD to KES',True)
            self.assertIn('32,500.00 KES',answer);self.assertIn('2026-12-07',answer)
            self.assertTrue(fetch.call_args.args[0].startswith('https://api.frankfurter.dev/'))

    def test_workspace_targets_cannot_be_shell_scripts_or_custom_protocols(self):
        self.assertEqual('https://example.com',launch_target('https://example.com'))
        for value in ('javascript:alert(1)','http://example.com','https://user:pass@example.com','powershell -c calc'):
            with self.assertRaises(ValueError):launch_target(value)
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            file=Path(folder)/'run.bat';file.write_text('echo test')
            with self.assertRaises(ValueError):launch_target(str(file))

    def test_saved_search_persists_and_failed_writes_do_not_look_saved(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            store=PracticalStore(Path(folder)/'saved.json')
            store.remember('Continue the report tomorrow')
            results=store.search('report','Review report',[{'id':'r','text':'Submit report'}])
            self.assertEqual({'Saved','Note','Reminder'},{r['source'] for r in results})
            self.assertEqual(1,len(PracticalStore(store.path).data['saved']))
            with patch('lumi.practical.os.replace',side_effect=OSError('busy')):
                with self.assertRaises(OSError):store.remember('must not appear saved')
            self.assertEqual(1,len(store.data['saved']))

    def test_weekday_repeats_survive_restart_pause_and_missed_days(self):
        friday=datetime(2026,12,11,16); now=[friday.timestamp()];messages=[]
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            path=Path(folder)/'reminders.json'
            manager=Reminders(path,lambda *args:messages.append(args),clock=lambda:now[0])
            row=manager.add('Timesheet',friday,'weekdays')
            manager.tick();self.assertEqual(1,len(messages))
            self.assertTrue(manager.complete(row['id']))
            self.assertEqual(datetime(2026,12,14,16),datetime.fromtimestamp(manager.pending()[0]['due']))
            manager.pause(row['id'],True);self.assertEqual([],manager.pending())
            manager=Reminders(path,lambda *_:None,clock=lambda:now[0])
            self.assertTrue(manager.pending(True)[0]['paused'])
            now[0]=datetime(2026,12,21,17).timestamp();manager.pause(row['id'],False)
            self.assertEqual(datetime(2026,12,22,16),datetime.fromtimestamp(manager.pending()[0]['due']))

    def test_snooze_does_not_shift_the_daily_civil_time(self):
        now=datetime(2026,12,8,9)
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            manager=Reminders(Path(folder)/'r.json',lambda *_:None,clock=lambda:now.timestamp())
            row=manager.add('Stretch',now,'daily');manager.snooze(row['id'],60);manager.complete(row['id'])
            self.assertEqual(datetime(2026,12,9,9),datetime.fromtimestamp(manager.pending()[0]['due']))


if __name__=='__main__':unittest.main()
