package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.i18n.t
import com.example.model.APP_NAME
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.components.LanguageTogglePill
import com.example.ui.components.LegalFooterBar
import com.example.ui.theme.*

@Composable
fun WelcomeScreen(
    lang: String,
    onSelectLang: (String) -> Unit,
    onFinishWelcome: (name: String, shop: String) -> Unit,
    onOpenPrivacy: () -> Unit,
    onOpenTerms: () -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var shop by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SoftCanvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 560.dp)
                .fillMaxWidth()
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                LanguageTogglePill(
                    lang = lang,
                    onSelectLang = onSelectLang,
                    lightSurface = true,
                )
            }

            Spacer(Modifier.height(18.dp))

            Box(
                modifier = Modifier
                    .size(68.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(EmeraldReceipt),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Filled.Storefront,
                    contentDescription = APP_NAME,
                    tint = Color.White,
                    modifier = Modifier.size(34.dp),
                )
            }

            Spacer(Modifier.height(14.dp))

            Text(
                text = t(lang, "welcomeTitle"),
                fontSize = 24.sp,
                fontWeight = FontWeight.ExtraBold,
                color = CharcoalHeader,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = t(lang, "welcomeSub"),
                fontSize = 14.sp,
                color = TextMuted,
                textAlign = TextAlign.Center,
            )

            Spacer(Modifier.height(20.dp))

            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                shadowElevation = 2.dp,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = t(lang, "createLocalProfile"),
                        fontSize = 17.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = CharcoalHeader,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = t(lang, "localProfileSub"),
                        fontSize = 13.sp,
                        color = TextMuted,
                    )

                    Spacer(Modifier.height(14.dp))
                    Text(
                        text = t(lang, "yourName"),
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF47635F),
                    )
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        placeholder = { Text(t(lang, "yourNamePlaceholder")) },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().testTag("welcome_name_input"),
                    )

                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = t(lang, "shopName"),
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF47635F),
                    )
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = shop,
                        onValueChange = { shop = it },
                        placeholder = { Text(t(lang, "shopNamePlaceholder")) },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().testTag("welcome_shop_input"),
                    )

                    Spacer(Modifier.height(16.dp))
                    Button(
                        onClick = { onFinishWelcome(name, shop) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = IndigoPrimary,
                            contentColor = Color.White,
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(50.dp).testTag("welcome_start_btn"),
                    ) {
                        Text(t(lang, "startNow"), fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    }

                    Spacer(Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = { onFinishWelcome("", "") },
                        border = BorderStroke(1.dp, CardBorder),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = MutedCardBg,
                            contentColor = EmeraldReceipt,
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp).testTag("welcome_skip_btn"),
                    ) {
                        Text(t(lang, "skipStart"), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    }
                }
            }

            Spacer(Modifier.height(16.dp))
            Text(
                text = t(lang, "offlineMode"),
                fontSize = 12.sp,
                color = TextMuted,
                textAlign = TextAlign.Center,
            )
        }

        Spacer(Modifier.weight(1f))
        LegalFooterBar(
            lang = lang,
            onOpenPrivacy = onOpenPrivacy,
            onOpenTerms = onOpenTerms,
        )
    }
}

@Composable
fun PinLockScreen(
    lang: String,
    onSelectLang: (String) -> Unit,
    onUnlockAttempt: (String) -> String,
    onWipeAllData: () -> Unit,
) {
    var pin by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }
    var confirmWipe by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(SoftCanvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(20.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                LanguageTogglePill(
                    lang = lang,
                    onSelectLang = onSelectLang,
                    lightSurface = true,
                )
            }

            Spacer(Modifier.height(24.dp))

            Surface(
                shape = RoundedCornerShape(22.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                shadowElevation = 4.dp,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .background(IndigoSoftBg),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Lock,
                            contentDescription = t(lang, "enterPinTitle"),
                            tint = IndigoPrimary,
                            modifier = Modifier.size(32.dp),
                        )
                    }

                    Spacer(Modifier.height(14.dp))
                    Text(
                        text = t(lang, "appName"),
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = CharcoalHeader,
                    )
                    Text(
                        text = t(lang, "enterPinTitle"),
                        fontSize = 14.sp,
                        color = TextMuted,
                    )

                    Spacer(Modifier.height(18.dp))
                    OutlinedTextField(
                        value = pin,
                        onValueChange = { raw ->
                            val clean = raw.filter { it.isDigit() }.take(4)
                            pin = clean
                            if (err.isNotEmpty()) err = ""
                        },
                        placeholder = { Text("••••") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        textStyle = LocalTextStyle.current.copy(
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 10.sp,
                            textAlign = TextAlign.Center,
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().testTag("pin_lock_input"),
                    )

                    if (err.isNotEmpty()) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = err,
                            color = DangerText,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }

                    Spacer(Modifier.height(16.dp))
                    Button(
                        onClick = {
                            if (pin.length != 4) {
                                err = t(lang, "pinLength")
                                return@Button
                            }
                            val res = onUnlockAttempt(pin)
                            if (res.isNotEmpty()) {
                                err = res
                                pin = ""
                            }
                        },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = IndigoPrimary,
                            contentColor = Color.White,
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp).testTag("pin_unlock_btn"),
                    ) {
                        Text(t(lang, "unlock"), fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    }

                    Spacer(Modifier.height(8.dp))
                    TextButton(
                        onClick = { confirmWipe = true },
                        modifier = Modifier.fillMaxWidth().height(48.dp).testTag("forgot_pin_btn"),
                    ) {
                        Text(
                            text = t(lang, "forgotPin"),
                            color = TextMuted,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }

    if (confirmWipe) {
        ConfirmActionDialog(
            title = t(lang, "forgotPin"),
            message = t(lang, "forgotPinConfirm"),
            confirmText = t(lang, "yes"),
            cancelText = t(lang, "cancel"),
            isDestructive = true,
            onConfirm = {
                confirmWipe = false
                onWipeAllData()
            },
            onDismiss = { confirmWipe = false },
        )
    }
}
