
function zoom_in() {

    this.classList.remove("zoom-out");
    this.classList.add('zoom-in');

}

function zoom_out() {

    this.classList.remove("zoom-in");
    this.classList.add('zoom-out');

}

function toggle_zoom() {

    this.classList.toggle('zoom-out');
    this.classList.toggle("zoom-in");

}

/** Global "+ show more": while the hidden cards open, scroll smoothly to the
    first of them (just below the sticky header), so the opening is visible
    instead of happening below the bottom of the screen. "- show less" is unchanged. **/
var show_more_pending = false;
var SHOW_MORE_DURATION = 700; // ms: opening of the hidden cards and scroll (Bootstrap default: 350)

function follow_show_more(event) {

    // react only to the cards of the global button (.multi-collapse)
    if (!event.target.classList.contains('multi-collapse')) {
        return;
    }

    // slower opening, so that tall cards visibly unroll; Bootstrap reads this
    // duration right after this event. Removed when the card is open (see main),
    // so "- show less" keeps its usual speed.
    event.target.style.transitionDuration = SHOW_MORE_DURATION + 'ms';

    // Bootstrap fires "show.bs.collapse" once per opening card: scroll only once per click
    if (show_more_pending) {
        return;
    }
    show_more_pending = true;

    // next frame: Bootstrap has started the opening, the cards are displayed with height 0
    requestAnimationFrame(function () {

        show_more_pending = false;

        var tops = Array.from(document.querySelectorAll('.multi-collapse')).map(function (el) {
            return el.getBoundingClientRect().top;
        });

        if (tops.length === 0) {
            return;
        }

        var header = document.querySelector('.sticky-top.top60');
        // the sticky header can be scrolled away on long pages: never use a negative offset
        var offset = (header ? Math.max(header.getBoundingClientRect().bottom, 0) : 0) + 8;

        var start = window.scrollY;
        var target = start + Math.min.apply(null, tops) - offset;
        var duration = SHOW_MORE_DURATION;
        var t0 = null;

        // scroll frame by frame: the page grows while the cards open,
        // so a single smooth scroll would stop at the old end of the page
        function step(now) {
            if (t0 === null) {
                t0 = now;
            }
            var p = Math.min((now - t0) / duration, 1);
            var ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            window.scrollTo({ top: start + (target - start) * ease, behavior: 'instant' });
            if (p < 1) {
                requestAnimationFrame(step);
            }
        }

        if (Math.abs(target - start) > 1) {
            requestAnimationFrame(step);
        }

    });

}

function main() {

    console.log("********************");
    console.log("* Welcome visitor! *");
    console.log("********************");

    document.getElementById('avatar').addEventListener('mouseover', zoom_in);
    document.getElementById('avatar').addEventListener('mouseout', zoom_out);
    
    document.getElementById('avatar').addEventListener('touchstart', toggle_zoom);
    // document.getElementById('avatar').addEventListener('touchstart', zoom_in);
    // document.getElementById('avatar').addEventListener('touchend', zoom_out);

    document.addEventListener('show.bs.collapse', follow_show_more);
    document.addEventListener('shown.bs.collapse', function (event) {
        event.target.style.transitionDuration = '';
    });

}

document.addEventListener("DOMContentLoaded", main);
