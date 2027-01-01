package com.drjeey.lumi;

import android.app.Activity;
import android.app.DatePickerDialog;
import android.os.Bundle;
import android.text.InputType;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

import java.time.LocalDate;
import java.time.ZoneId;

/** Where goals are written. The island can't take typing, so it opens this. */
public class GoalsActivity extends Activity {
    private static final int INK = 0xFF1C1C1E, GREY = 0xFF6B6B72;

    private LinearLayout list;
    private EditText words;
    private Button date;
    private long due = Goals.NO_DATE;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        int gap = dp(24);
        page.setPadding(gap, gap * 2, gap, gap);
        text(page, "My goals", 28, INK);
        text(page, "Lumi brings them up in the island now and then, and more often as their date gets close.", 15, GREY);

        words = new EditText(this);
        words.setHint("What do you want to achieve?");
        words.setTextColor(INK);
        words.setHintTextColor(GREY);
        words.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        page.addView(words);
        date = button(page, "Add a date (optional)", this::pick);
        button(page, "Save goal", this::save);

        Switch pops = new Switch(this);
        pops.setText("Pop goals up now and then");
        pops.setTextColor(INK);
        pops.setTextSize(16);
        pops.setPadding(0, dp(12), 0, dp(4));
        pops.setChecked(getSharedPreferences("lumi", MODE_PRIVATE).getBoolean("goalPops", true));
        pops.setOnCheckedChangeListener((v, yes) -> getSharedPreferences("lumi", MODE_PRIVATE).edit().putBoolean("goalPops", yes).apply());
        page.addView(pops);
        text(page, "Turn it off if others can see your screen.", 13, GREY);

        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        page.addView(list);
        ScrollView scroll = new ScrollView(this);
        scroll.setFitsSystemWindows(true);
        scroll.addView(page);
        setContentView(scroll);
        if (b != null) {
            due = b.getLong("due", Goals.NO_DATE);
            dateLabel();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putLong("due", due);
    }

    @Override
    protected void onResume() {
        super.onResume();
        show();
    }

    private void pick() {
        LocalDate from = due == Goals.NO_DATE ? LocalDate.now() : LocalDate.ofEpochDay(due);
        DatePickerDialog picker = new DatePickerDialog(this, (v, y, m, d) -> {
            due = LocalDate.of(y, m + 1, d).toEpochDay();
            dateLabel();
        }, from.getYear(), from.getMonthValue() - 1, from.getDayOfMonth());
        picker.getDatePicker().setMinDate(LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli());
        picker.show();
    }

    private void dateLabel() {
        if (due == Goals.NO_DATE) {
            date.setText("Add a date (optional)");
        } else {
            Goals.Goal g = new Goals.Goal();
            g.due = due;
            date.setText("Date: " + g.date() + " · " + g.when());
        }
    }

    private void save() {
        String s = words.getText().toString().trim();
        if (s.isEmpty()) {
            words.setError("Write the goal first");
            return;
        }
        Goals.Goal g = Goals.add(this, s, due);
        words.setText("");
        due = Goals.NO_DATE;
        dateLabel();
        show();
        if (Island.on != null) Island.on.goal(g.id);  // the island shows it straight back
    }

    private void show() {
        list.removeAllViews();
        for (Goals.Goal g : Goals.open(this)) row(g);
        for (Goals.Goal g : Goals.all(this)) if (g.done) row(g);
    }

    private void row(Goals.Goal g) {
        TextView t = text(list, g.text, 18, g.done ? GREY : INK);
        t.setPadding(0, dp(18), 0, dp(2));
        if (g.done) t.setPaintFlags(t.getPaintFlags() | android.graphics.Paint.STRIKE_THRU_TEXT_FLAG);
        if (g.dated()) text(list, g.date() + (g.done ? "" : " · " + g.when()), 14, g.done || g.left() > 3 ? GREY : 0xFFC25A00);
        LinearLayout buttons = new LinearLayout(this);
        button(buttons, g.done ? "Not done yet" : "Done", () -> {
            Goals.done(this, g.id, !g.done);
            show();
        });
        button(buttons, "Delete", () -> {
            Goals.delete(this, g.id);
            show();
        });
        list.addView(buttons);
    }

    private int dp(int n) {
        return (int) (n * getResources().getDisplayMetrics().density);
    }

    private TextView text(LinearLayout into, String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setPadding(0, 0, 0, dp(8));
        into.addView(t);
        return t;
    }

    private Button button(LinearLayout into, String s, Runnable go) {
        Button b = new Button(this);
        b.setAllCaps(false);
        b.setText(s);
        b.setOnClickListener(v -> go.run());
        into.addView(b);
        return b;
    }
}
