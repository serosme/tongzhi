package me.seros.tongzhi

import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.*
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Spacing = 16.dp
private val ControlSize = 48.dp
private val ContentPadding = PaddingValues(horizontal = Spacing, vertical = 12.dp)
private val Pill = RoundedCornerShape(ControlSize / 2)
private val MessageLineHeight = LineHeightStyle(
    alignment = LineHeightStyle.Alignment.Center,
    trim = LineHeightStyle.Trim.None,
)

@Composable
fun TongzhiTheme(content: @Composable () -> Unit) {
    val colors = if (isSystemInDarkTheme()) darkColorScheme(
        primary = Color(0xffeeeeee), onPrimary = Color(0xff111111),
        background = Color(0xff121212), surface = Color(0xff121212), surfaceVariant = Color(0xff292929),
    ) else lightColorScheme(
        primary = Color(0xff111111), onPrimary = Color.White,
        background = Color.White, surface = Color.White, surfaceVariant = Color(0xfff1f1f1),
    )
    MaterialTheme(colorScheme = colors, content = content)
}

@Composable
fun ConversationScreen(
    messages: List<Message>, draft: String, error: Int?,
    onDraft: (String) -> Unit, onSettings: () -> Unit, onSend: () -> Unit,
) {
    val list = rememberLazyListState()
    val colors = MaterialTheme.colorScheme
    val messageStyle = TextStyle(color = colors.onSurface, fontSize = 16.sp, lineHeight = 24.sp,
        lineHeightStyle = MessageLineHeight)
    val messageFrame = Modifier.heightIn(min = ControlSize)
        .background(colors.surfaceVariant, Pill).padding(ContentPadding)
    // 列表按消息 ID 保留位置，在新消息参与布局前记录是否处于底部。
    val atBottom = !list.canScrollBackward
    LaunchedEffect(messages.firstOrNull()?.id) {
        if (atBottom) list.requestScrollToItem(0)
    }
    val background = colors.background
    val clear = background.copy(alpha = 0f)
    Scaffold(
        modifier = Modifier.imePadding().windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal)),
        containerColor = background,
        topBar = {
            Spacer(Modifier.fillMaxWidth()
                .background(Brush.verticalGradient(listOf(background, clear)))
                .statusBarsPadding().height(Spacing))
        },
        bottomBar = {
            Row(
                Modifier.fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(clear, background)))
                    .navigationBarsPadding().padding(Spacing),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing),
            ) {
                BasicTextField(
                    draft, onDraft,
                    Modifier.weight(1f).then(messageFrame)
                        .onPreviewKeyEvent { event ->
                            if (event.key != Key.Enter && event.key != Key.NumPadEnter) return@onPreviewKeyEvent false
                            if (event.type == KeyEventType.KeyDown && event.nativeKeyEvent.repeatCount == 0) onSend()
                            true
                        },
                    maxLines = 3,
                    textStyle = messageStyle,
                    decorationBox = { field ->
                        Box(contentAlignment = Alignment.CenterStart) { field() }
                    },
                    cursorBrush = SolidColor(colors.primary),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { onSend() }),
                )
                Box(
                    Modifier.size(ControlSize).clip(CircleShape)
                        .background(colors.primary)
                        .combinedClickable(
                            role = Role.Button,
                            onClick = onSend,
                            onLongClickLabel = stringResource(R.string.settings),
                            onLongClick = onSettings,
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(painterResource(R.drawable.ic_ui_send), stringResource(R.string.send),
                        tint = colors.onPrimary)
                }
            }
        },
    ) { insets ->
        val focus = LocalFocusManager.current
        val messageArea = Modifier.fillMaxSize().pointerInput(focus) {
            detectTapGestures(onTap = { focus.clearFocus() })
        }
        Box(messageArea, contentAlignment = Alignment.Center) {
            // 首尾消息停在控件外，滚动时允许列表从两端渐变下方经过。
            LazyColumn(Modifier.fillMaxSize(), state = list, reverseLayout = true,
                contentPadding = PaddingValues(
                    start = Spacing, end = Spacing,
                    top = insets.calculateTopPadding(),
                    bottom = insets.calculateBottomPadding(),
                ),
                verticalArrangement = Arrangement.spacedBy(Spacing, Alignment.Bottom)) {
                items(messages, key = { it.id }) { message ->
                    Box(messageFrame, contentAlignment = Alignment.CenterStart) {
                        Text(message.text, style = messageStyle)
                    }
                }
            }
            if (messages.isEmpty() && error != null) {
                Text(stringResource(error), Modifier.padding(insets), color = colors.onSurfaceVariant)
            }
        }
    }
}

@Composable
fun SettingsDialog(settings: ConnectionSettings,
    save: (ConnectionSettings) -> Unit, onDismiss: () -> Unit) {
    var server by remember { mutableStateOf(settings.server) }
    var token by remember { mutableStateOf(settings.token) }
    AlertDialog(onDismissRequest = onDismiss, title = { Text(stringResource(R.string.settings)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing)) {
                OutlinedTextField(server, { server = it }, singleLine = true,
                    label = { Text(stringResource(R.string.server)) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri))
                OutlinedTextField(token, { token = it }, singleLine = true,
                    label = { Text(stringResource(R.string.token)) },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
            }
        },
        confirmButton = {
            TextButton({ save(ConnectionSettings(server.trim(), token.trim())) }) {
                Text(stringResource(R.string.save))
            }
        })
}
