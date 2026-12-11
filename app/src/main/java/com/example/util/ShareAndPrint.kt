package com.example.util

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.net.Uri
import android.print.PrintAttributes
import android.print.PrintManager
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import com.example.i18n.bizNameFor
import com.example.i18n.t
import com.example.model.*
import java.io.File
import java.io.FileOutputStream

fun shareTextToWhatsAppOrChooser(context: Context, text: String) {
    val waUri = Uri.parse("https://wa.me/?text=${Uri.encode(text)}")
    val waIntent = Intent(Intent.ACTION_VIEW, waUri).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    try {
        context.startActivity(waIntent)
    } catch (_: Exception) {
        val share = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }
        context.startActivity(Intent.createChooser(share, APP_NAME))
    }
}

fun openWhatsAppHelpline(context: Context, message: String) {
    val uri = Uri.parse("https://wa.me/$SUPPORT_WHATSAPP?text=${Uri.encode(message)}")
    try {
        context.startActivity(Intent(Intent.ACTION_VIEW, uri))
    } catch (_: Exception) {
        shareTextToWhatsAppOrChooser(context, message)
    }
}

fun dialPhone(context: Context, phone: String) {
    val clean = phone.trim()
    if (clean.isEmpty()) return
    val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clean"))
    runCatching { context.startActivity(intent) }
}

fun openEmailSupport(context: Context, email: String = SUPPORT_EMAIL) {
    val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:$email")).apply {
        putExtra(Intent.EXTRA_SUBJECT, "$APP_NAME Support")
    }
    runCatching { context.startActivity(Intent.createChooser(intent, email)) }
}

fun openExternalUrl(context: Context, url: String) {
    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
}

fun sharePlainText(context: Context, text: String, subject: String = APP_NAME) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, subject)
        putExtra(Intent.EXTRA_TEXT, text)
    }
    context.startActivity(Intent.createChooser(intent, subject))
}

fun copyAvatarToInternalStorage(context: Context, sourceUri: Uri): String? {
    return runCatching {
        val dir = File(context.filesDir, "avatars").apply { mkdirs() }
        val target = File(dir, "profile_avatar_${System.currentTimeMillis()}.jpg")
        context.contentResolver.openInputStream(sourceUri)?.use { input ->
            FileOutputStream(target).use { output ->
                input.copyTo(output)
            }
        } ?: return null
        target.absolutePath
    }.getOrNull()
}

// ---- Visiting Card 1050x600 PNG Generator (exact vector storefront + gradient) ----
fun renderVisitingCardBitmap(
    theme: CardThemeOption,
    businessName: String,
    typeLabel: String,
    owner: String,
    phone: String,
    address: String,
): Bitmap {
    val w = 1050
    val h = 600
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)

    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = LinearGradient(
            0f, 0f, w.toFloat(), h.toFloat(),
            theme.fromHex.toInt(), theme.toHex.toInt(),
            Shader.TileMode.CLAMP,
        )
    }
    canvas.drawRect(0f, 0f, w.toFloat(), h.toFloat(), bgPaint)

    // Soft decorative circles
    val circlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.argb(30, 255, 255, 255)
    }
    canvas.drawCircle(920f, 90f, 180f, circlePaint)
    canvas.drawCircle(90f, 520f, 140f, circlePaint)

    // Vector storefront illustration on right
    val sx = 700f
    val sy = 150f
    val white92 = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.argb(235, 255, 255, 255) }
    val toPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = theme.toHex.toInt() }
    val fromPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = theme.fromHex.toInt() }
    val accentPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = theme.accentHex.toInt() }
    val whitePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.WHITE }
    val windowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.argb(217, 255, 255, 255) }

    canvas.drawRect(sx, sy + 90f, sx + 260f, sy + 280f, white92)
    canvas.drawRect(sx, sy + 90f, sx + 260f, sy + 104f, toPaint)
    for (i in 0 until 5) {
        val p = if (i % 2 == 0) whitePaint else accentPaint
        val left = sx + i * 52f
        canvas.drawRect(left, sy + 40f, left + 52f, sy + 92f, p)
        canvas.drawArc(RectF(left, sy + 66f, left + 52f, sy + 118f), 0f, 180f, true, p)
    }
    canvas.drawRect(sx + 100f, sy + 190f, sx + 160f, sy + 280f, fromPaint)
    canvas.drawRect(sx + 20f, sy + 150f, sx + 80f, sy + 210f, windowPaint)
    canvas.drawRect(sx + 180f, sy + 150f, sx + 240f, sy + 210f, windowPaint)

    // Text content on left
    val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.WHITE
        textSize = 52f
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val titleLayout = StaticLayout.Builder.obtain(
        businessName.ifBlank { APP_NAME }, 0, businessName.ifBlank { APP_NAME }.length, titlePaint, 600
    ).setAlignment(Layout.Alignment.ALIGN_NORMAL).setMaxLines(2).build()
    canvas.save()
    canvas.translate(60f, 80f)
    titleLayout.draw(canvas)
    canvas.restore()

    val typePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = theme.accentHex.toInt()
        textSize = 30f
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    canvas.drawText(typeLabel, 60f, 225f, typePaint)

    val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.WHITE
        textSize = 33f
    }
    var yCursor = 300f
    if (owner.isNotBlank()) {
        canvas.drawText(owner, 60f, yCursor, linePaint)
        yCursor += 50f
    }
    if (phone.isNotBlank()) {
        canvas.drawText(phone, 60f, yCursor, linePaint)
        yCursor += 50f
    }
    if (address.isNotBlank()) {
        val addrPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = android.graphics.Color.argb(217, 255, 255, 255)
            textSize = 27f
        }
        val addrLayout = StaticLayout.Builder.obtain(address, 0, address.length, addrPaint, 600)
            .setMaxLines(3).build()
        canvas.save()
        canvas.translate(60f, yCursor - 20f)
        addrLayout.draw(canvas)
        canvas.restore()
    }

    val watermarkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.argb(140, 255, 255, 255)
        textSize = 26f
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        textAlign = Paint.Align.RIGHT
    }
    canvas.drawText(APP_NAME, w - 40f, h - 30f, watermarkPaint)
    return bmp
}

fun shareVisitingCardBitmap(context: Context, bmp: Bitmap) {
    runCatching {
        val dir = File(context.cacheDir, "cards").apply { mkdirs() }
        val file = File(dir, "hisab-khata-visiting-card.png")
        FileOutputStream(file).use { out ->
            bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, APP_NAME))
    }
}

fun printHtmlDocument(context: Context, jobName: String, html: String) {
    val webView = WebView(context)
    webView.webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView?, url: String?) {
            val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
            val adapter = webView.createPrintDocumentAdapter(jobName)
            printManager.print(jobName, adapter, PrintAttributes.Builder().build())
        }
    }
    webView.loadDataWithBaseURL(null, html, "text/HTML", "UTF-8", null)
}

fun printCustomerListPdf(context: Context, lang: String, state: AppState) {
    val cur = state.settings.currency
    val totals = dashboardTotals(state)
    val rows = state.customers.joinToString("") { c ->
        val bal = customerTotals(state.entries, c.id).balance
        "<tr><td>${c.name.escapeHtml()}</td><td>${c.phone.escapeHtml()}</td><td>${fmtMoney(bal, cur).escapeHtml()}</td></tr>"
    }
    val html = """
        <!doctype html><html><head><meta charset="utf-8"><style>
        body{font-family:sans-serif;padding:24px;color:#12312E;}
        h2{color:#065F46;margin-bottom:4px;}
        table{width:100%;border-collapse:collapse;margin:16px 0;}
        th,td{border:1px solid #CBD5D3;padding:8px 10px;text-align:left;font-size:13px;}
        th{background:#E7EFED;color:#065F46;}
        </style></head><body>
        <h2>${bizNameFor(state, lang).escapeHtml()} — ${t(lang, "printTitle").escapeHtml()}</h2>
        <p>${fmtDate(todayISO())} · ${t(lang, "totalCustomers")}: ${state.customers.size}</p>
        <table><thead><tr><th>${t(lang, "name")}</th><th>${t(lang, "phone")}</th><th>${t(lang, "balance")}</th></tr></thead>
        <tbody>$rows</tbody></table>
        <p><b>${t(lang, "leneHain")}:</b> ${fmtMoney(totals.totalUdhaar, cur)} &nbsp; <b>${t(lang, "deneHain")}:</b> ${fmtMoney(totals.totalDena, cur)}</p>
        </body></html>
    """.trimIndent()
    printHtmlDocument(context, "HisabKhata_Customers", html)
}

fun printReceiptPdf(context: Context, lang: String, r: ReceiptData) {
    val isWinner = r.kind == "winner"
    val html = """
        <!doctype html><html><head><meta charset="utf-8"><style>
        body{font-family:sans-serif;display:flex;justify-content:center;padding:30px;}
        .card{background:#0D5C46;color:#fff;padding:24px;border-radius:16px;width:300px;text-align:center;}
        .amt{font-size:28px;font-weight:bold;color:#10B981;background:#fff;padding:12px;border-radius:10px;margin:16px 0;}
        hr{border:0;border-top:1px solid rgba(255,255,255,0.3);margin:14px 0;}
        p{margin:6px 0;font-size:13px;}
        </style></head><body>
        <div class="card">
          <h2 style="margin:0 0 6px 0;">Hisab Khata</h2>
          <p style="opacity:0.9;">${if (isWinner) t(lang, "bcReceived") else t(lang, "receiptPayment")}</p>
          <hr/>
          <p><strong>${t(lang, "memberName")}: ${r.memberName.escapeHtml()}</strong></p>
          <p>${t(lang, "committeeName")}: ${r.committeeName.escapeHtml()}</p>
          <p>${t(lang, "receiptMonth")}: ${monthLabel(r.month, lang).escapeHtml()}</p>
          <p>${t(lang, "date")}: ${fmtDate(r.date).escapeHtml()}</p>
          <div class="amt">${r.amountText.escapeHtml()}</div>
          <p style="text-transform:uppercase;letter-spacing:1px;">${t(lang, "receiptStatus")}: ${if (isWinner) t(lang, "bcReceived") else t(lang, "paidSuccessfully")}</p>
          <p style="margin-top:8px;">${t(lang, "remainingBalance")}: ${r.remainingBalanceText.escapeHtml()}</p>
        </div></body></html>
    """.trimIndent()
    printHtmlDocument(context, "HisabKhata_Receipt_${r.memberName}", html)
}

private fun String.escapeHtml(): String =
    replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;")
