import SwiftUI
import WebKit
import UIKit

@main
struct WisataParfumPOS: App {
    var body: some Scene {
        WindowGroup { POSWebView().ignoresSafeArea(edges: .bottom) }
    }
}

struct POSWebView: UIViewRepresentable {
    let target = URL(string: posURL)!

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        let coordinator = context.coordinator
        config.userContentController.add(coordinator, name: "printReceipt")
        config.userContentController.addUserScript(WKUserScript(
            source: "window.print = () => window.webkit.messageHandlers.printReceipt.postMessage('print')",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = coordinator
        webView.uiDelegate = coordinator
        coordinator.webView = webView
        webView.load(URLRequest(url: target))
        return webView
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator(target: target) }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        let target: URL
        weak var webView: WKWebView?

        init(target: URL) { self.target = target }

        func allowed(_ url: URL?) -> Bool {
            url?.scheme == "https" && url?.host == target.host && (url?.port ?? 443) == (target.port ?? 443)
        }

        func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if allowed(action.request.url) { decisionHandler(.allow); return }
            if let url = action.request.url, url.scheme == "https",
               ["wa.me", "web.whatsapp.com"].contains(url.host ?? "") {
                UIApplication.shared.open(url)
            }
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url, url.scheme == "https",
               ["wa.me", "web.whatsapp.com"].contains(url.host ?? "") {
                UIApplication.shared.open(url)
            }
            return nil
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, allowed(message.frameInfo.request.url),
                  message.body as? String == "print", let view = webView else { return }
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = "Wisata Parfum POS"
            info.outputType = .grayscale
            let printer = UIPrintInteractionController.shared
            printer.printInfo = info
            printer.printFormatter = view.viewPrintFormatter()
            if UIDevice.current.userInterfaceIdiom == .pad {
                printer.present(from: view.bounds, in: view, animated: true, completionHandler: nil)
            } else {
                printer.present(animated: true, completionHandler: nil)
            }
        }
    }
}
