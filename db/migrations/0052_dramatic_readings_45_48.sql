-- Replace only reading material. Preserve IDs, archived versions and learner records.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $narrative$
DECLARE
  entry jsonb; old_r jsonb; new_r jsonb; current_r jsonb; expected jsonb; actual jsonb;
  lid uuid; rid uuid; bid uuid; prior_version integer; slot integer; item record;
BEGIN
 FOR entry IN SELECT value FROM jsonb_array_elements($data$[
  {
    "slug": "lesson-45",
    "prior": {
      "title": "Ὁ βίος ὡς ἀπολογία",
      "paragraphs": [
        {
          "gloss": [
            {
              "greek": "δικαστηρίῳ",
              "english": "court"
            },
            {
              "greek": "μεγαληγόρως",
              "english": "loftily, with high claims"
            },
            {
              "greek": "ἔγραψαν",
              "english": "wrote; aorist active of γράφω"
            },
            {
              "greek": "μεγαληγορία",
              "english": "lofty speech"
            },
            {
              "greek": "ἀφροσύνη",
              "english": "foolishness"
            },
            {
              "greek": "σκοπόν",
              "english": "purpose"
            }
          ],
          "greek": "Ὁ Ξενοφῶν περὶ τῆς Σωκράτους ἀπολογίας γράφει. οὐκ ἐν τῷ δικαστηρίῳ παρῆν, ἀλλὰ τὸν Ἑρμογένην μάρτυρα τοῦ λόγου παρέχει. ζητεῖ δὲ διὰ τί ὁ Σωκράτης μεγαληγόρως εἶπεν. καὶ ἄλλοι περὶ αὐτοῦ ἔγραψαν· ὁ Ξενοφῶν δὲ οἴεται δεῖν τὴν γνώμην τοῦ ἀνδρὸς δηλοῦν, ἵνα μὴ ἡ μεγαληγορία ἀφροσύνη δοκῇ εἶναι. ἡ οὖν διήγησις ἔχει σκοπόν."
        },
        {
          "gloss": [
            {
              "greek": "παρεσκευάζετο",
              "english": "was being prepared"
            },
            {
              "greek": "κατήγοροι",
              "english": "accusers"
            },
            {
              "greek": "ἐφρόντιζεν",
              "english": "was concerned"
            },
            {
              "greek": "ἀπολογίαν",
              "english": "defense"
            },
            {
              "greek": "ἀρκέσειν",
              "english": "to suffice; future infinitive"
            },
            {
              "greek": "πεισθῶσιν",
              "english": "are persuaded; aorist passive subjunctive"
            }
          ],
          "greek": "Ὁ Ἑρμογένης ὁρῶν τὸν Σωκράτη περὶ ἄλλων διαλεγόμενον ἐθαύμαζεν. ἡ δίκη παρεσκευάζετο, οἱ δὲ κατήγοροι οὐκ ἡσύχαζον. τὰ μὲν ὀνόματα τῶν κατηγόρων ἐν τῇ πόλει ἠκούετο, ὁ δὲ φίλος περὶ τῆς σωτηρίας ἐφρόντιζεν. ἠρώτα οὖν εἰ δεῖ τὸν Σωκράτη καὶ τὴν ἀπολογίαν σκοπεῖν. οὐ γὰρ ἀρκέσειν ἐνόμιζεν τὸ δίκαιον, ἐὰν οἱ δικασταὶ μὴ πεισθῶσιν."
        },
        {
          "gloss": [
            {
              "greek": "παρεσκεύασται",
              "english": "has been prepared; perfect middle/passive"
            },
            {
              "greek": "διέζη",
              "english": "lived through his life"
            },
            {
              "greek": "τεθέανται",
              "english": "have observed; perfect of θεάομαι"
            },
            {
              "greek": "κεκοσμημένος",
              "english": "adorned; perfect passive participle"
            },
            {
              "greek": "προπαρασκευὴν",
              "english": "preparation"
            },
            {
              "greek": "ἑρμηνεύει",
              "english": "interprets"
            }
          ],
          "greek": "Ὁ δὲ Σωκράτης ἀπεκρίνατο ὅτι ὁ βίος αὐτῷ πρὸς τὴν ἀπολογίαν παρεσκεύασται. οὐ γὰρ ἀδικῶν διέζη, ἀλλὰ τὰ δίκαια πράττων. τὰ δὲ ἔργα, ἃ οἱ φίλοι τεθέανται, οὐκ ὀλίγην μαρτυρίαν παρέχει. ἡ ἀπολογία οὐ λόγος ἐν μιᾷ ἡμέρᾳ κεκοσμημένος μόνον ἐστίν, ἀλλὰ καὶ βίος πολὺν χρόνον ἐξεταζόμενος. οὕτω τὴν προπαρασκευὴν ἑρμηνεύει."
        },
        {
          "gloss": [
            {
              "greek": "πέπεισται",
              "english": "has been persuaded, is convinced"
            },
            {
              "greek": "ἀποφεύγουσιν",
              "english": "are acquitted"
            },
            {
              "greek": "δαιμονίου",
              "english": "divine sign"
            },
            {
              "greek": "ἐτράπετο",
              "english": "turned"
            },
            {
              "greek": "σημεῖον",
              "english": "sign"
            },
            {
              "greek": "μετέδωκε",
              "english": "communicated; not a dated first-news claim"
            }
          ],
          "greek": "Ὁ Ἑρμογένης οὐκ εὐθὺς πέπεισται. ἐν γὰρ τοῖς δικαστηρίοις οἱ μὲν ἄδικοι ἀποφεύγουσιν, οἱ δὲ δίκαιοι κατακρίνονται. δεῖ οὖν καὶ πρὸς τὴν τῶν ἀκουόντων γνώμην λέγειν. ὁ δὲ Σωκράτης περὶ τοῦ δαιμονίου διηγεῖται. ὅτε πρὸς τὴν ἀπολογίαν ἐτράπετο, ἐναντίον αὐτῷ ἐγένετο τὸ σημεῖον. ταύτην τὴν ἀπόκρισιν ὁ Ἑρμογένης μετέδωκε τῷ Ξενοφῶντι."
        },
        {
          "gloss": [
            {
              "greek": "γῆρας",
              "english": "old age"
            },
            {
              "greek": "διάνοιαν",
              "english": "understanding"
            },
            {
              "greek": "ἱκανὸς",
              "english": "sufficient"
            },
            {
              "greek": "καθ᾽ ἣν",
              "english": "in accordance with which"
            },
            {
              "greek": "προσέρχεται",
              "english": "approaches"
            }
          ],
          "greek": "Ὁ Σωκράτης καὶ τὸ γῆρας σκοπεῖ. φοβεῖται μὴ ὁ χρόνος τὴν μνήμην καὶ τὴν διάνοιαν βλάπτῃ. ὁ παρὼν βίος αὐτῷ ἱκανὸς δοκεῖ, καὶ τὸν θάνατον οὐ πάντων τῶν κακῶν μέγιστον νομίζει. οὐ τοῦτο διδάσκει ὁ Ξενοφῶν, ὅτι πᾶς ἄνθρωπος τὴν αὐτὴν κρίσιν ποιεῖται· τὴν τοῦ Σωκράτους γνώμην ἐξηγεῖται, καθ᾽ ἣν ἐκεῖνος τῇ δίκῃ προσέρχεται."
        },
        {
          "gloss": [
            {
              "greek": "ὑπάρχον",
              "english": "what holds"
            },
            {
              "greek": "γέγραπται",
              "english": "stands written"
            },
            {
              "greek": "ἐπείσθη",
              "english": "was persuaded"
            },
            {
              "greek": "ἐπέπειστο",
              "english": "had been persuaded; pluperfect"
            },
            {
              "greek": "κατάστασιν",
              "english": "state"
            },
            {
              "greek": "μεταφράζωμεν",
              "english": "let us translate"
            }
          ],
          "greek": "Ἐν τῇ ἡμετέρᾳ ἀσκήσει διακρίνομεν τὸ γενόμενον καὶ τὸ νῦν ὑπάρχον. ὁ λόγος ἐγράφη· νῦν γέγραπται. ὁ φίλος ἐπείσθη· νῦν πέπεισται. πρὶν τὸν ἄλλον ἐλθεῖν, ἤδη ἐπέπειστο. τὰ μὲν πρῶτα ῥήματα πράξεις ὡς ὅλας δηλοῖ, τὰ δὲ ἄλλα τὴν ἐκ τῶν πράξεων κατάστασιν. μὴ πάντα τῷ αὐτῷ τρόπῳ μεταφράζωμεν."
        },
        {
          "gloss": [
            {
              "greek": "ἀκροατὴν",
              "english": "listener"
            },
            {
              "greek": "ἀπαλλάττει",
              "english": "releases"
            },
            {
              "greek": "τεκμήρια",
              "english": "evidence"
            },
            {
              "greek": "συγκρίνομεν",
              "english": "we compare"
            },
            {
              "greek": "ἅμα",
              "english": "together"
            }
          ],
          "greek": "Τέλος ἐρωτῶμεν ποία ἀπολογία τῷ δικαστῇ πιστοτέρα φαίνεται. ὁ κεκοσμημένος λόγος δύναται ὠφελεῖν, ἀλλὰ δεῖ καὶ τὰ ἔργα ἐξετάζειν. ὁ δὲ ἐπαινούμενος βίος οὐκ ἀπαλλάττει τὸν ἀκροατὴν τοῦ κρίνειν. τὸν μὲν φίλον ἀκούομεν, τὸν δὲ συγγραφέα ἐξετάζομεν, καὶ τὸν λόγον πρὸς τὰ τεκμήρια συγκρίνομεν. οὕτως ἡ φιλία καὶ ἡ κρίσις ἅμα μένουσιν."
        }
      ],
      "translation": "Xenophon writes about Socrates’ defense. He was not present in the court, but offers Hermogenes as a witness to the account. He asks why Socrates spoke so loftily. Others too wrote about him; Xenophon thinks that the man’s intention must be made clear, so that the lofty speech may not appear foolishness. The narrative therefore has a purpose.\n\nHermogenes was surprised to see Socrates discussing other matters. The trial was being prepared, and the accusers were not idle. The accusers’ names were being heard in the city, while the friend worried about Socrates’ safety. He therefore asked whether Socrates ought also to consider his defense. He thought that justice would not suffice if the jurors were not persuaded.\n\nSocrates replied that his life had been prepared by him as a defense. For he had lived not by doing wrong but by acting justly. The deeds that his friends have observed provide substantial testimony. A defense is not merely a speech adorned in a single day, but also a life examined over a long time. In this way he interprets preparation.\n\nHermogenes is not immediately convinced. In the courts the unjust are sometimes acquitted and the just condemned. One must therefore speak with the listeners’ judgment in mind. Socrates, however, tells of the divine sign. When he turned to preparing his defense, the sign opposed him. Hermogenes communicated this response to Xenophon.\n\nSocrates also considers old age. He fears that time may damage memory and understanding. His present life seems sufficient to him, and he does not regard death as the greatest of all evils. Xenophon does not teach here that every person makes the same judgment; he explains Socrates’ view, in accordance with which Socrates approaches the trial.\n\nIn our exercise we distinguish what happened from what now holds. The speech was written; now it stands written. The friend was persuaded; now he is convinced. Before the other person arrived, he had already been persuaded. The first verbs present actions as wholes, while the others present the state arising from the actions. Let us not translate everything in the same way.\n\nFinally we ask what kind of defense appears more credible to a judge. An adorned speech can help, but the deeds must also be examined. A praised life does not release the listener from judging. We listen to the friend, examine the writer, and compare the account with the evidence. In this way friendship and judgment remain together.\n",
      "introduction": [
        "Xenophon, Apology 1–9. 365 Greek words in 7 paragraphs.",
        "Adapted from Xenophon’s Apology 1–9. Xenophon identifies Hermogenes as his informant. Perfect and pluperfect descriptions and the concluding discussion are course compositions. This lesson concerns preparation, not the entire trial.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "notesMarkdown": "Adapted from Xenophon’s Apology 1–9. Xenophon identifies Hermogenes as his informant. Perfect and pluperfect descriptions and the concluding discussion are course compositions. This lesson concerns preparation, not the entire trial.",
      "sourceCitation": "Xenophon, Apology 1–9. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "audioPlaceholder": "Reading audio has not yet been recorded."
    },
    "replacement": {
      "title": "Ὁ βίος ὡς ἀπολογία",
      "audioPlaceholder": "Reading audio has not yet been recorded.",
      "introduction": [
        "Xenophon, Apology 1–9. 375 Greek words in 7 paragraphs.",
        "Xenophon names Hermogenes as his informant in Apology 1–9. The mock examination is invented. Listen for the difference between persuading someone, being convinced now and having already been convinced before arriving.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "paragraphs": [
        {
          "greek": "Πρῲ μὲν ἧκεν ὁ Ἑρμογένης, ἵνα μόνῳ τῷ Σωκράτει συγγένοιτο. ἤδη δὲ ὁ ἥλιος ὑψηλὸς ἦν, καὶ αὐτοῖς διώριστο ὅπως χρὴ τὸν υἱὸν ἑνός τινος τῶν φίλων παιδεύειν καὶ τίνι δεῖ τὸν πατέρα συμβουλεύεσθαι καὶ ὅσα δύναται τελεῖν. τέλος δὲ λαβόμενος τοῦ βραχίονος αὐτοῦ ὁ Ἑρμογένης εἶπεν· «εἷς ἔτι λοιπός ἐστιν, ὦ Σώκρατες, περὶ οὗ φροντίζω.»",
          "gloss": [
            {
              "greek": "Πρῲ",
              "english": "early in the morning"
            },
            {
              "greek": "συγγένοιτο",
              "english": "might spend time with"
            },
            {
              "greek": "διώριστο",
              "english": "had been settled, pluperfect passive"
            },
            {
              "greek": "τελεῖν",
              "english": "to pay"
            },
            {
              "greek": "λαβόμενος",
              "english": "taking hold of"
            },
            {
              "greek": "βραχίονος",
              "english": "arm"
            },
            {
              "greek": "φροντίζω",
              "english": "I am concerned"
            }
          ]
        },
        {
          "greek": "«ἄγε δὴ καὶ τοῦτον αὔριον δεῦρο.» «ἀλλ᾽ αὔριον ἴσως ἐν τῷ δικαστηρίῳ ἔσται. ποῦ γάρ σοί ἐστιν, ὦ Σώκρατες, ἡ ἀπολογία;» ὁ δὲ τὼ χεῖρε προύτεινεν. ὁ οὖν Ἑρμογένης πρὸς αὐτὰς ἀποβλέψας ἔφη· «τί οὖν; οὐδέν σοι γέγραπται;» «καὶ μήν,» ἔφη ὁ Σωκράτης, «ἐμοὶ ἡ ἀπολογία ἐπιμελέστερον παρεσκεύασται ἢ ἄλλος λόγος ὧν πώποτε ἀκήκοας.»",
          "gloss": [
            {
              "greek": "δεῦρο",
              "english": "here, hither"
            },
            {
              "greek": "δικαστηρίῳ",
              "english": "court"
            },
            {
              "greek": "τὼ χεῖρε",
              "english": "both hands, dual"
            },
            {
              "greek": "προύτεινεν",
              "english": "held out"
            },
            {
              "greek": "σοι γέγραπται",
              "english": "has been written by you"
            },
            {
              "greek": "παρεσκεύασται",
              "english": "has been prepared"
            },
            {
              "greek": "ἀκήκοας",
              "english": "you have heard"
            }
          ]
        },
        {
          "greek": "«καὶ ποῦ δή ἐστιν ὁ οὕτω καλῶς παρεσκευασμένος λόγος;» «ἐν τῇ τοῦ πιστοτάτου ὧν οἶδα μαρτυρίᾳ.» «ἄγε δή, ἀκούσωμεν αὐτοῦ.» «ἀνάστηθι τοίνυν, ὦ Ἑρμόγενες. πόσον χρόνον ἐμὲ γιγνώσκεις;» «πολλὰ ἔτη.» «ἤδη οὖν με εἶδες ἐν τοσούτῳ χρόνῳ τινὰ ἀδικοῦντα;» «οὐδέποτε.» «αὕτη τοίνυν μοι ἡ ἀπολογία. ταύτην παρασκευάζων ἅπαντα τὸν βίον διατετέλεκα.» ὁ μὲν οὖν Ἑρμογένης περιέμενεν, ὁ δὲ ἤδη ἐπεπαύετο.",
          "gloss": [
            {
              "greek": "παρεσκευασμένος",
              "english": "prepared, perfect passive participle"
            },
            {
              "greek": "πιστοτάτου",
              "english": "most trustworthy"
            },
            {
              "greek": "μαρτυρίᾳ",
              "english": "testimony"
            },
            {
              "greek": "ἀνάστηθι",
              "english": "stand up"
            },
            {
              "greek": "διατετέλεκα",
              "english": "I have continued throughout"
            },
            {
              "greek": "περιέμενεν",
              "english": "kept waiting"
            },
            {
              "greek": "ἐπεπαύετο",
              "english": "had stopped speaking"
            }
          ]
        },
        {
          "greek": "«ἐγὼ μὲν πέπεισμαι,» ἔφη ὁ Ἑρμογένης· «ἀλλὰ καὶ πρὶν ἐλθεῖν ἤδη ἐπεπείσμην. τί δὲ ὁ τότε πρῶτόν σε ὀψόμενος ἀκροατής; πολλάκις εἶδον τοὺς μὲν ἀδικοῦντας ἀποφυγόντας, ὅτι τοὺς δικαστὰς εἰς ἔλεον προήγαγον, τοὺς δὲ μηδὲν ἀδικοῦντας θανάτῳ ζημιωθέντας. ἃ οὖν ἐγὼ ἐν πολλοῖς ἔτεσιν ἔμαθον, ταῦτα ἀξιοῖς τὸν οὐ γιγνώσκοντά με πρὸ μεσημβρίας μαθεῖν;»",
          "gloss": [
            {
              "greek": "πέπεισμαι",
              "english": "I am convinced"
            },
            {
              "greek": "ἐπεπείσμην",
              "english": "I had been convinced"
            },
            {
              "greek": "ὀψόμενος",
              "english": "who will see"
            },
            {
              "greek": "ἀκροατής",
              "english": "listener"
            },
            {
              "greek": "ἀποφυγόντας",
              "english": "acquitted"
            },
            {
              "greek": "ἔλεον",
              "english": "pity"
            },
            {
              "greek": "οὐ γιγνώσκοντά με",
              "english": "one who does not know me"
            },
            {
              "greek": "πρὸ μεσημβρίας",
              "english": "before noon"
            }
          ]
        },
        {
          "greek": "«εἰκότως μέντοι φροντίζεις. καὶ γὰρ ἐγὼ δὶς ἤδη ἠρξάμην σκοπεῖν ὅπως ἂν κοσμήσαιμι τὸν λόγον, ἵνα μὴ δοκῶ ἀπαράσκευος εἰς τὸ δικαστήριον ἥκειν· δὶς δέ μοι ἐναντιοῦτο τὸ δαιμόνιον σημεῖον.»",
          "gloss": [
            {
              "greek": "εἰκότως",
              "english": "with good reason"
            },
            {
              "greek": "δὶς",
              "english": "twice"
            },
            {
              "greek": "κοσμήσαιμι",
              "english": "I might adorn"
            },
            {
              "greek": "ἀπαράσκευος",
              "english": "unprepared"
            },
            {
              "greek": "δὶς δέ",
              "english": "and twice"
            },
            {
              "greek": "ἐναντιοῦτο",
              "english": "opposed"
            },
            {
              "greek": "σημεῖον",
              "english": "sign"
            }
          ]
        },
        {
          "greek": "«πῶς οὖν ἑρμηνεύεις τὸ σημεῖον;» «ἴσως τῷ θεῷ δοκεῖ καιρὸς εἶναί μοι ἤδη ἀποθνῄσκειν.» ἀνεχώρησεν ὁ Ἑρμογένης. «σκόπει δή,» ἔφη ὁ Σωκράτης, «ἐν οἵᾳ νῦν εἰμι καταστάσει. ἔτι γὰρ οὕτω καλῶς ὁρῶ ὥστε γιγνώσκειν ὅτι οὐκ ἀρέσκει σοι ἃ λέγω. ἀκούω δέ σου καὶ μανθάνω παρὰ σοῦ καὶ αὔριον μεμνήσομαι ὧν τήμερον εἶπας. τί οὖν τούτων μοι καταλείψει τὸ γῆρας, ἐπειδὰν καὶ ἡ διάνοια ἀσθενεστέρα γένηται;»",
          "gloss": [
            {
              "greek": "ἑρμηνεύεις",
              "english": "you interpret"
            },
            {
              "greek": "καιρὸς",
              "english": "right time"
            },
            {
              "greek": "ἀνεχώρησεν",
              "english": "stepped back"
            },
            {
              "greek": "καταστάσει",
              "english": "condition"
            },
            {
              "greek": "μεμνήσομαι",
              "english": "I shall remember"
            },
            {
              "greek": "γῆρας",
              "english": "old age"
            },
            {
              "greek": "διάνοια",
              "english": "understanding"
            }
          ]
        },
        {
          "greek": "πάλιν ἐκαθέζετο ὁ Ἑρμογένης. «καὶ τοῖς δικασταῖς ταῦτα ἐρεῖς;» «ἐρῶ γε ὡς εὖ μοι δοκῶ βεβιωκέναι.» «ἀλλὰ τὴν μεγαληγορίαν ἴσως ἀφροσύνην νομιούσιν.» «σοὶ δὲ τὰ ἔργα ἱκανὰ τεκμήρια ἔσται τοῦ εὖ μοι παρεσκευάσθαι τὴν ἀπολογίαν;» «πάνυ γε.» «ἴθι τοίνυν ἅμα ἐμοί. ὅταν γὰρ λέγω οἷον βίον βεβίωκα, εἷς γοῦν παρέσται ὁ εἰδὼς εἰ ἀληθῆ λέγω.»",
          "gloss": [
            {
              "greek": "ἐκαθέζετο",
              "english": "sat down"
            },
            {
              "greek": "βεβιωκέναι",
              "english": "to have lived"
            },
            {
              "greek": "μεγαληγορίαν",
              "english": "lofty speech"
            },
            {
              "greek": "ἀφροσύνην",
              "english": "foolishness"
            },
            {
              "greek": "τεκμήρια",
              "english": "pieces of evidence"
            },
            {
              "greek": "παρεσκευάσθαι",
              "english": "to have been prepared, perfect passive infinitive"
            },
            {
              "greek": "ἅμα ἐμοί",
              "english": "along with me"
            },
            {
              "greek": "παρέσται",
              "english": "will be present"
            }
          ]
        }
      ],
      "translation": "Hermogenes had come early so that he might have Socrates to himself. By the time the sun was high, they had settled how a friend’s son was to be educated, whom his father ought to consult, and even how much he could afford to pay. At last Hermogenes put a hand on Socrates’ arm. “There is one man left whose affairs concern me.”\n\n“Bring him along tomorrow.” “He may be in court tomorrow. Socrates, where is your defense speech?” Socrates held out both hands. Hermogenes looked at them. “Nothing has been written?” he asked. “And yet,” said Socrates, “my defense has been prepared by me with greater care than any speech you have ever heard.”\n\n“And where is this carefully prepared speech to be found?” “In the evidence of the most trustworthy witness I know.” “Then let me hear him.” “Very well. Stand up, Hermogenes. How long have you known me?” “Many years.” “In all that time have you ever seen me wrong anyone?” “Never.” “There you have my defense. I have spent my whole life preparing it.” Hermogenes waited. Socrates had finished.\n\n“I am persuaded,” said Hermogenes. “But I had already been persuaded before I came here. What of a listener who has never seen you until the day of your trial? I have seen guilty men acquitted because they moved the judges to pity. I have seen innocent men condemned to death. Will you leave it to a stranger to discover in a morning what I have learned in all these years?”\n\n“You are right to be concerned. Twice I began to consider how to adorn my speech. I wanted to avoid appearing in court unprepared. Twice the divine sign opposed me.”\n\n“And how do you interpret the sign?” “Perhaps the god thinks this a good time for me to die.” Hermogenes drew back. “Look at the condition I am in,” Socrates went on. “I can still see you well enough to know that my answer displeases you. I can hear you, learn from you, and remember tomorrow what you said today. How much of that will old age leave me when my understanding too grows weaker?”\n\nHermogenes sat down again. “You will say all this to the judges?” “I shall tell them how well I think I have lived.” “They may take such lofty speech for foolishness.” “Will my deeds be sufficient evidence for you that I have prepared my defense well?” “Yes.” “Then come with me, Hermogenes. When I tell them how I have lived, there will be at least one man present who knows whether I speak the truth.”\n",
      "sourceCitation": "Xenophon, Apology 1–9. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "notesMarkdown": "Xenophon names Hermogenes as his informant in Apology 1–9. The mock examination is invented. Listen for the difference between persuading someone, being convinced now and having already been convinced before arriving."
    }
  },
  {
    "slug": "lesson-46",
    "prior": {
      "title": "Τί ἴσμεν περὶ τοῦ Σωκράτους;",
      "paragraphs": [
        {
          "gloss": [
            {
              "greek": "ἥδονται",
              "english": "are pleased"
            },
            {
              "greek": "θορυβοῦσιν",
              "english": "make an uproar"
            },
            {
              "greek": "εἴρηκεν",
              "english": "has spoken; perfect active"
            },
            {
              "greek": "φάναι",
              "english": "to say; infinitive of φημί"
            },
            {
              "greek": "χωρὶς",
              "english": "separately"
            }
          ],
          "greek": "Ὁ Σωκράτης ἐν τῇ τοῦ Ξενοφῶντος ἀπολογίᾳ περὶ τοῦ βίου μεγάλους λόγους λέγει. οὐ πάντες οἱ ἀκούοντες ἥδονται· τινὲς γὰρ θορυβοῦσιν. ὁ δὲ συγγραφεὺς ζητεῖ διὰ τί ὁ ἀνὴρ οὕτως εἴρηκεν. οὐκ ἀρκεῖ φάναι ὅτι οἱ δικασταὶ κακοὶ ἦσαν. δεῖ τὰ λεγόμενα, τὴν τοῦ λέγοντος γνώμην καὶ τὴν τῶν ἀκουόντων ἀπόκρισιν χωρὶς ἐξετάζειν."
        },
        {
          "gloss": [
            {
              "greek": "προβάλλει",
              "english": "puts forward"
            },
            {
              "greek": "κεκρατηκέναι",
              "english": "to have mastered; perfect infinitive"
            },
            {
              "greek": "συνόντων",
              "english": "associates"
            },
            {
              "greek": "εἰληφέναι",
              "english": "to have taken; perfect infinitive"
            },
            {
              "greek": "μέμφεται",
              "english": "criticizes; with dative"
            },
            {
              "greek": "κινεῖν",
              "english": "to stir"
            }
          ],
          "greek": "Ὁ Σωκράτης τὴν ἑαυτοῦ ἐλευθερίαν καὶ σωφροσύνην προβάλλει. τῶν γὰρ ἐπιθυμιῶν κεκρατηκέναι φησίν, καὶ οὐ χρήματα παρὰ τῶν συνόντων εἰληφέναι. ὅσα δὲ λέγει οἱ ἀκούοντες οὐ πάντες ὁμοίως δέχονται. ὁ μὲν νομίζει τοῦτο τεκμήριον ἀρετῆς εἶναι, ὁ δὲ μέμφεται τῇ μεγαληγορίᾳ. ἡ αὐτὴ φωνὴ δύναται διαφόρους κρίσεις κινεῖν."
        },
        {
          "gloss": [
            {
              "greek": "Ἀπομνημονεύμασιν",
              "english": "Memorabilia"
            },
            {
              "greek": "συνεγένοντο",
              "english": "associated; aorist"
            },
            {
              "greek": "συνουσίαν",
              "english": "association"
            },
            {
              "greek": "αἰτίαν ποιεῖται",
              "english": "makes an accusation"
            },
            {
              "greek": "ἐχρῶντο",
              "english": "used; with dative"
            },
            {
              "greek": "παιδείᾳ",
              "english": "education"
            }
          ],
          "greek": "Ἐν ἑτέρῳ δὲ βιβλίῳ, τοῖς Ἀπομνημονεύμασιν, ὁ Ξενοφῶν περὶ Κριτίου καὶ Ἀλκιβιάδου γράφει. οὗτοι τῷ Σωκράτει συνεγένοντο, ἔπειτα δὲ πολλὰ κακὰ τῇ πόλει ἐποίησαν. ὁ κατηγορῶν τὴν συνουσίαν αἰτίαν ποιεῖται· ὁ δὲ Ξενοφῶν ἀπολογεῖται καὶ ἐξετάζει πῶς ἐχρῶντο τῇ παιδείᾳ. οὐ τὸν αὐτὸν λόγον ἐν τοῖς δύο βιβλίοις ἀναγιγνώσκομεν."
        },
        {
          "gloss": [
            {
              "greek": "πεπόνθει",
              "english": "had suffered; pluperfect"
            },
            {
              "greek": "ἐβεβλάφεσαν",
              "english": "had harmed; pluperfect"
            },
            {
              "greek": "ἀπολωλέκεσαν",
              "english": "had lost; pluperfect active"
            },
            {
              "greek": "πατρίδος",
              "english": "homeland"
            },
            {
              "greek": "παρεληλυθὸς",
              "english": "past; perfect participle"
            },
            {
              "greek": "φωτίζει",
              "english": "illuminates"
            }
          ],
          "greek": "Πρὸ τῆς δίκης ἡ πόλις πολλὰ πεπόνθει. πόλεμος καὶ ἧττα καὶ στάσις τοὺς πολίτας ἐβεβλάφεσαν. τινὲς φίλους ἀπολωλέκεσαν, ἄλλοι ἐκ τῆς πατρίδος ἔφυγον. ἀλλὰ ταῦτα μνημονεύειν οὐ ταὐτόν ἐστι τῷ εἰδέναι τί ἕκαστος τῶν δικαστῶν ἐνόμιζεν. τὸ παρεληλυθὸς τὴν δίκην φωτίζει, οὐ μὴν ἀντὶ μαρτυρίας περὶ πάσης γνώμης ἐστίν."
        },
        {
          "gloss": [
            {
              "greek": "ἴσμεν",
              "english": "we know"
            },
            {
              "greek": "οἶδα",
              "english": "I know"
            },
            {
              "greek": "γέγραφεν",
              "english": "has written"
            },
            {
              "greek": "ὠργίσθη",
              "english": "became angry"
            },
            {
              "greek": "γνῶσιν",
              "english": "knowledge"
            },
            {
              "greek": "ᾔδειν",
              "english": "I knew"
            }
          ],
          "greek": "Ἐρωτῶμεν οὖν τί ἴσμεν καὶ τί οἰόμεθα. οἶδα ὅτι ὁ Ξενοφῶν τοῦτο γέγραφεν· οὐκ οἶδα ὅτι πᾶς δικαστὴς διὰ τὴν αὐτὴν αἰτίαν ὠργίσθη. ἴσμεν τὰ ἐν τῷ βιβλίῳ γεγραμμένα, ἀλλὰ δεῖ τὴν ἀπόδειξιν περὶ τοῦ πράγματος ζητεῖν. τὸ οἶδα μορφὴν παρακειμένου ἔχει, νῦν δὲ γνῶσιν δηλοῖ. τὸ δὲ ᾔδειν γνῶσιν ἐν παρελθόντι χρόνῳ."
        },
        {
          "gloss": [
            {
              "greek": "εἰρήκει",
              "english": "had spoken"
            },
            {
              "greek": "ἀποκρίνασθαι",
              "english": "to reply"
            },
            {
              "greek": "εἰρημένον",
              "english": "spoken; perfect passive participle"
            },
            {
              "greek": "συνάπτει",
              "english": "connects"
            },
            {
              "greek": "παρελθόντα",
              "english": "past"
            },
            {
              "greek": "ἀγγλικῇ",
              "english": "English; course terminology"
            }
          ],
          "greek": "Συγκρίνωμεν τρεῖς λόγους. ὁ κατήγορος εἶπεν· ὁ κατήγορος εἴρηκεν· ὁ κατήγορος ἤδη εἰρήκει πρὶν τὸν ἄλλον ἀποκρίνασθαι. ὁ μὲν πρῶτος τὴν πρᾶξιν διηγεῖται, ὁ δὲ δεύτερος τὸν εἰρημένον λόγον πρὸς τὸ νῦν συνάπτει, ὁ δὲ τρίτος πρὸς χρόνον ἤδη παρελθόντα. οὐ πᾶσα τοιαύτη διαφορὰ ἐν μιᾷ ἀγγλικῇ λέξει φαίνεται."
        },
        {
          "gloss": [
            {
              "greek": "ἀκρίβειαν",
              "english": "precision"
            },
            {
              "greek": "αἰτεῖ",
              "english": "demands"
            },
            {
              "greek": "συνῆν",
              "english": "associated with"
            },
            {
              "greek": "δεδίδαχεν",
              "english": "has taught"
            },
            {
              "greek": "ἀντιλέγοντας",
              "english": "those objecting"
            },
            {
              "greek": "τιθέντες",
              "english": "putting"
            }
          ],
          "greek": "Ἡ δὲ δικαιοσύνη τῆς κρίσεως καὶ ἀκρίβειαν τῶν λόγων αἰτεῖ. ἄλλο «ὁ ἀνὴρ τούτοις συνῆν», ἄλλο «ὁ ἀνὴρ πάντα τὰ ἐκείνων ἔργα δεδίδαχεν». τὸ δεύτερον πλείονος ἀποδείξεως δεῖται. οὕτω καὶ τὸν Σωκράτη καὶ τοὺς ἀντιλέγοντας ἀκούομεν, μὴ τὴν φιλίαν ἀντὶ τοῦ τεκμηρίου τιθέντες μηδὲ τὴν ὀργὴν ἀντὶ τοῦ λόγου."
        }
      ],
      "translation": "Socrates makes lofty claims about his life in Xenophon’s Apology. Not all the listeners are pleased: some make an uproar. The writer asks why the man has spoken this way. It is not enough to say that the jurors were bad. We must examine separately what was said, the speaker’s intention, and the listeners’ response.\n\nSocrates puts forward his own freedom and moderation. He says that he has mastered his desires and has not taken money from his associates. The listeners do not all receive what he says in the same way. One considers it evidence of virtue; another criticizes the lofty speech. The same utterance can provoke different judgments.\n\nIn another work, the Memorabilia, Xenophon writes about Critias and Alcibiades. These two associated with Socrates and later did much harm to the city. The accuser makes their association an accusation; Xenophon defends Socrates and examines how they used their education. We are not reading the same argument in the two works.\n\nBefore the trial the city had suffered much. War, defeat, and civil conflict had harmed the citizens. Some had lost friends; others went into exile from their homeland. Remembering these things is not the same as knowing what each juror thought. The past illuminates the trial, but it is not testimony about every opinion.\n\nWe therefore ask what we know and what we suppose. I know that Xenophon has written this; I do not know that every juror became angry for the same reason. We know what is written in the book, but must seek evidence concerning the event. Oida has perfect form but expresses present knowledge. Ēidein expresses knowledge at a past time.\n\nLet us compare three statements. The accuser spoke; the accuser has spoken; the accuser had already spoken before the other replied. The first narrates the act, the second connects the utterance with the present, and the third with a past reference time. Not every such difference appears in a single English word.\n\nJustice in judgment also demands precision in statements. “The man associated with them” is one thing; “The man has taught all their actions” another. The second needs more evidence. In this way we listen both to Socrates and to his opponents, putting neither friendship in place of evidence nor anger in place of argument.\n",
      "introduction": [
        "Xenophon, Apology 20–23; contextual comparison with Memorabilia 1.2.9–12. 350 Greek words in 7 paragraphs.",
        "Based on Apology 20–23 with a separately labeled comparison to Memorabilia 1.2.9–12. Associations with Critias and Alcibiades are context, not substitute formal charges or proof of individual jurors’ motives. Reporting and perfect-system examples are course compositions.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "notesMarkdown": "Based on Apology 20–23 with a separately labeled comparison to Memorabilia 1.2.9–12. Associations with Critias and Alcibiades are context, not substitute formal charges or proof of individual jurors’ motives. Reporting and perfect-system examples are course compositions.",
      "sourceCitation": "Xenophon, Apology 20–23; contextual comparison with Memorabilia 1.2.9–12. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "audioPlaceholder": "Reading audio has not yet been recorded."
    },
    "replacement": {
      "title": "Τί ἴσμεν περὶ τοῦ Σωκράτους;",
      "audioPlaceholder": "Reading audio has not yet been recorded.",
      "introduction": [
        "Xenophon, Apology 14–18; contextual comparison with Memorabilia 1.2.9–12. 399 Greek words in 7 paragraphs.",
        "The fictional father and son hear the uproar in Xenophon’s Apology 14–18. Their quarrel draws separately on Memorabilia 1.2.9–12. One family’s losses cannot tell us why every juror voted as he did.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "paragraphs": [
        {
          "greek": "Τῇ δὲ τῆς δίκης ἡμέρᾳ νεανίας τις πρὸ τοῦ δικαστηρίου ἐντυγχάνει τῷ πατρί. «ἥκεις ἄρα καὶ σύ, ὦ πάτερ.» «βούλομαι γὰρ ἀκοῦσαι τούτου τοῦ ἀνδρὸς ὃς τὸν ἐμὸν υἱὸν δεδίδαχε πρὸς πᾶν ὅ τι ἂν λέγω ἀντερωτᾶν.» «ἐγγὺς τοίνυν αὐτοῦ σοι στατέον· ἤδη γὰρ χαλεπῶς ἀκούεις.» «τοῦτό γε ἤκουσα.»",
          "gloss": [
            {
              "greek": "πρὸ τοῦ δικαστηρίου",
              "english": "outside the court"
            },
            {
              "greek": "ἐντυγχάνει",
              "english": "meets"
            },
            {
              "greek": "δεδίδαχε",
              "english": "has taught"
            },
            {
              "greek": "ὅ τι ἂν λέγω",
              "english": "whatever I say"
            },
            {
              "greek": "ἀντερωτᾶν",
              "english": "to ask a question in return"
            },
            {
              "greek": "στατέον",
              "english": "one must stand"
            }
          ]
        },
        {
          "greek": "μόλις δὲ χώραν ἐν τοῖς τελευταίοις εὑρίσκουσιν. ὁ μὲν παῖς πολλάκις ἑώρακε τὸν Σωκράτη ἐν τῇ ἀγορᾷ, ὁ δὲ πατὴρ οὐδεπώποτε. «τίς οὖν ἐστιν;» «ὁ τῷ Ἑρμογένει διαλεγόμενος.» «ἐκεῖνος ὁ μικρός; ἐγὼ δὲ τῆς μητρός σου ἀκούων ὅσον δύναται παρὰ σοὶ διπλάσιον αὐτὸν ᾤμην εἶναι.»",
          "gloss": [
            {
              "greek": "μόλις",
              "english": "with difficulty"
            },
            {
              "greek": "ἐν τοῖς τελευταίοις",
              "english": "among those at the back"
            },
            {
              "greek": "ἑώρακε",
              "english": "has seen"
            },
            {
              "greek": "οὐδεπώποτε",
              "english": "never yet"
            },
            {
              "greek": "διπλάσιον",
              "english": "twice as large"
            },
            {
              "greek": "ᾤμην",
              "english": "I supposed"
            }
          ]
        },
        {
          "greek": "παύεται δὲ γελῶν ὁ πατήρ. «ἆρά ποτε Κριτίαν εἶδες αὐτῷ συνόντα;» «οὐκ ἔγωγε. ὅτε γὰρ πρῶτον Σωκράτει ἐνέτυχον, ἤδη ἐτεθνήκει Κριτίας.» «ἐγὼ δ᾽ ᾔδη πολλοὺς οὓς Κριτίας καὶ οἱ τριάκοντα ἐκ τῆς πατρίδος ἐξήλασαν. εἷς δ᾽ ἦν καὶ ὁ ἐμὸς ἀδελφός. μηνὸς δ᾽ ὕστερον καὶ ἡμεῖς ἐφύγομεν. ἆρ᾽ ἐπιλέλησαι ἃ πεπόνθαμεν; καὶ μὴν καὶ ἀκήκοας οἷά ἐστιν ἃ Ἀλκιβιάδης δέδρακε. ἀμφοτέροις δὲ συνουσία πρὸς Σωκράτη ἐγένετο. τί οὖν θαυμαστὸν εἰ συνάπτω τὰ τούτων ὀνόματα τῷ ἐκείνου;»",
          "gloss": [
            {
              "greek": "συνόντα",
              "english": "associating with"
            },
            {
              "greek": "ἐτεθνήκει",
              "english": "had died"
            },
            {
              "greek": "ᾔδη",
              "english": "I knew"
            },
            {
              "greek": "ἐξήλασαν",
              "english": "drove out"
            },
            {
              "greek": "ἐπιλέλησαι",
              "english": "have you forgotten"
            },
            {
              "greek": "πεπόνθαμεν",
              "english": "we have suffered"
            },
            {
              "greek": "δέδρακε",
              "english": "has done"
            },
            {
              "greek": "συνουσία",
              "english": "association"
            },
            {
              "greek": "συνάπτω",
              "english": "I connect"
            }
          ]
        },
        {
          "greek": "«ὦ πάτερ, ὁ θεῖος κατελθὼν τί οἴκαδε ἤνεγκεν;» «ἱμάτιον. τί δή;» «φεύγων δὲ τί εἰλήφει;» «ἱμάτιον καὶ ἀργύριον ὀλίγον καὶ τοὺς αὐλούς.» «πολλάκις αὐτῷ ἐμέμφου ὅτι τοὺς αὐλοὺς ἀπέδοτο. τίς δ᾽ αὐτὸν αὐλεῖν ἐδίδαξεν;» «ἐγώ.» «τίς δὲ πωλεῖν;»",
          "gloss": [
            {
              "greek": "θεῖος",
              "english": "uncle"
            },
            {
              "greek": "κατελθὼν",
              "english": "on returning from exile"
            },
            {
              "greek": "εἰλήφει",
              "english": "had taken"
            },
            {
              "greek": "αὐλούς",
              "english": "pipes"
            },
            {
              "greek": "ἐμέμφου",
              "english": "you used to criticize"
            },
            {
              "greek": "ἀπέδοτο",
              "english": "sold"
            },
            {
              "greek": "αὐλεῖν",
              "english": "to play the pipes"
            }
          ]
        },
        {
          "greek": "ταῦτα μὲν εἰρήκει ὁ νεανίας, ὁ δὲ πατὴρ τέως μὲν σιγᾷ, ἔπειτα δέ φησιν· «εὖ γε ταύτην τὴν τέχνην μεμάθηκας. ἀλλὰ μετὰ τῆς αὐτῆς ἀκριβείας ἀπόκριναί μοι. εἰ τἀλλότρια πωλεῖν ἐδίδαξα αὐτόν, ἆρ᾽ ἂν ἔτι ὑπὲρ ἐμοῦ ἔλεγες;» «οὐ δῆτα. ἀλλ᾽ ἆρα Σωκράτης ἐκείνους ταῦτα ποιεῖν δεδίδαχεν;» «οὐκ οἶδα. ἀκούω μὲν αὐτὸν πολλοὺς πεπαιδευκέναι, ἀλλ᾽ ἄλλο ἀκοῦσαι καὶ ἄλλο εἰδέναι. τὸν μὲν ἀδελφὸν γιγνώσκω· τὰ δ᾽ ἐκείνων διάφορα. τῶν γὰρ ἐκείνοις πρὸς Σωκράτη εἰρημένων οὐδεμίαν γνῶσιν ἔχω. διὰ τοῦτο καὶ ἦλθον.»",
          "gloss": [
            {
              "greek": "εἰρήκει",
              "english": "had spoken"
            },
            {
              "greek": "τέως",
              "english": "for a while"
            },
            {
              "greek": "μεμάθηκας",
              "english": "you have learned"
            },
            {
              "greek": "ἀκριβείας",
              "english": "precision"
            },
            {
              "greek": "τἀλλότρια",
              "english": "other people’s property"
            },
            {
              "greek": "οὐκ οἶδα",
              "english": "I do not know"
            },
            {
              "greek": "διάφορα",
              "english": "different"
            },
            {
              "greek": "γνῶσιν",
              "english": "knowledge"
            },
            {
              "greek": "πεπαιδευκέναι",
              "english": "to have educated"
            }
          ]
        },
        {
          "greek": "«ὁμοίως τοίνυν κρῖνε κἀκεῖνον καὶ σαυτόν. τεκμήριον ζήτει· τοῦτο γὰρ πλείονος ἀποδείξεως δεῖται.» πρὶν δὲ τὸν πατέρα ἀποκρίνασθαι σιγὴ γίγνεται. χρόνον μέν τινα ὁ πατὴρ συνίησιν ἃ λέγει Σωκράτης. ἐπεὶ δὲ λέγει ὅσα ὁ θεὸς αὐτῷ σεσήμαγκεν, ἅμα πολλοὶ θορυβοῦσιν. μόλις δὲ ἀκούει τοῦ Ἀπόλλωνος τοὔνομα. «τί φησιν;» «ἐρομένου Χαιρεφῶντος ἐν Δελφοῖς ἀνελεῖν φησι τὸν θεὸν μηδένα εἶναι ἑαυτοῦ ἐλευθεριώτερον μηδὲ δικαιότερον μηδὲ σωφρονέστερον.»",
          "gloss": [
            {
              "greek": "πλείονος ἀποδείξεως δεῖται",
              "english": "needs more proof"
            },
            {
              "greek": "ὁμοίως",
              "english": "in the same way"
            },
            {
              "greek": "κἀκεῖνον",
              "english": "that man too"
            },
            {
              "greek": "συνίησιν",
              "english": "understands"
            },
            {
              "greek": "σεσήμαγκεν",
              "english": "has indicated"
            },
            {
              "greek": "θορυβοῦσιν",
              "english": "raise an uproar"
            },
            {
              "greek": "τοὔνομα",
              "english": "the name"
            },
            {
              "greek": "ἐρομένου Χαιρεφῶντος",
              "english": "when Chaerephon asked"
            },
            {
              "greek": "ἀνελεῖν",
              "english": "to have given an oracular answer"
            }
          ]
        },
        {
          "greek": "διπλάσιος ὁ θόρυβος γίγνεται. «ἐλευθερίαν δὲ πόσην ἡμῖν τοσαῦτα πεπονθόσι κατέλιπεν ὁ τούτου μαθητὴς Κριτίας;» βοᾷ ὁ πατήρ. ἐπιστρέφεται ὁ υἱός· ὑπὸ γὰρ ὀργῆς ὁ γέρων τῇ ἑαυτοῦ φωνῇ κεκράτηκε τῆς τοῦ Σωκράτους. «ὦ πάτερ, βούλει ἀκούειν ἃ λέγει;» κατανεύει ὁ γέρων. «ἔα τοίνυν ἐμὲ ἀκούειν.»",
          "gloss": [
            {
              "greek": "ἐλευθερίαν",
              "english": "freedom"
            },
            {
              "greek": "πεπονθόσι",
              "english": "having suffered"
            },
            {
              "greek": "κατέλιπεν",
              "english": "left"
            },
            {
              "greek": "ἐπιστρέφεται",
              "english": "turns round"
            },
            {
              "greek": "ὑπὸ γὰρ ὀργῆς",
              "english": "in anger"
            },
            {
              "greek": "φωνῇ",
              "english": "voice"
            },
            {
              "greek": "κεκράτηκε",
              "english": "has overpowered"
            },
            {
              "greek": "κατανεύει",
              "english": "nods assent"
            },
            {
              "greek": "ἔα",
              "english": "allow"
            }
          ]
        }
      ],
      "translation": "On the day of the trial a young man finds his father outside the court. “You have come after all!” “I want to hear the man who has taught my son to question every word I say.” “Then you must stand close to him, Father. You have already lost much of your hearing.” “I heard that.”\n\nThey find a place near the back. The son has often seen Socrates in the marketplace. His father has never seen him. “Which is he?” “The one talking to Hermogenes.” “That little man? From what your mother says about his power over you, I supposed him to be twice that size.”\n\nThe smile leaves the father’s face. “Did you ever see Critias with him?” “No. By the time I first met Socrates, Critias was dead.” “I knew men whom Critias and the Thirty drove from their homeland. Your uncle was one. We followed him a month later. Have you forgotten what we have suffered? And you have heard what Alcibiades did. Both men kept company with Socrates. Is it so strange that I connect their names with his?”\n\n“Father, what did my uncle bring back when he came home?” “His cloak. Why?” “And what had he taken with him?” “A cloak, a little money, and his flute.” “You have often criticized him for selling the flute. Who taught him to play?” “I did.” “And who taught him to sell it?”\n\nWhen the young man had said this, his father was silent for a moment. “You have learned that trick very well. Now answer me with equal precision. If I had taught him to sell what belonged to another man, would you still defend me?” “No. Did Socrates teach those two to do what they did?” “I hear he has educated many people, but hearing and knowing are two different things. I know my brother. Those two are a different matter. I have no knowledge of what passed between them and Socrates. That is why I wanted to come.”\n\n“Then judge him in the same way you want me to judge you. Ask for evidence. That claim needs more proof.” Before the father can reply, the court falls silent. For a time the father can follow the defense. Then Socrates speaks of the signs he has received from the god. Several voices rise together. Above the uproar the old man hears the name of Apollo. “What does he say?” “That Chaerephon asked at Delphi, and the god answered that no one was freer, more just, or more self-controlled than Socrates.”\n\nThe uproar doubles. “And how much freedom did his pupil Critias leave us after all we suffered?” the father cries. His son turns. In his anger the old man has drowned out the answer. “Father, do you want to hear him?” The old man nods. “Then let me listen.”\n",
      "sourceCitation": "Xenophon, Apology 14–18; contextual comparison with Memorabilia 1.2.9–12. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "notesMarkdown": "The fictional father and son hear the uproar in Xenophon’s Apology 14–18. Their quarrel draws separately on Memorabilia 1.2.9–12. One family’s losses cannot tell us why every juror voted as he did."
    }
  },
  {
    "slug": "lesson-47",
    "prior": {
      "title": "Τί φησιν ὁ Σωκράτης;",
      "paragraphs": [
        {
          "gloss": [
            {
              "greek": "προτίθησιν",
              "english": "sets out"
            },
            {
              "greek": "νομίζειν",
              "english": "to acknowledge, recognize here"
            },
            {
              "greek": "δαιμόνια",
              "english": "divine things"
            },
            {
              "greek": "εἰσφέρειν",
              "english": "to introduce"
            },
            {
              "greek": "διαφθείρειν",
              "english": "to corrupt"
            },
            {
              "greek": "ὁμολογούμενα",
              "english": "accepted"
            }
          ],
          "greek": "Ὁ Ξενοφῶν τὴν τοῦ Σωκράτους ἀπολογίαν διηγεῖται καὶ τὰς αἰτίας προτίθησιν. ὁ κατήγορος φησὶ τὸν Σωκράτη τοὺς μὲν τῆς πόλεως θεοὺς οὐ νομίζειν, καινὰ δὲ δαιμόνια εἰσφέρειν καὶ τοὺς νέους διαφθείρειν. ταῦτα κατηγορίαι εἰσίν, οὐχ ὑπὸ τοῦ ἀναγιγνώσκοντος ἤδη ὁμολογούμενα. πρῶτον οὖν ἀκριβῶς ἀκούσωμεν τί ἕκαστος λέγει, ἔπειτα δὲ πῶς ἀποκρίνεται ὁ Σωκράτης."
        },
        {
          "gloss": [
            {
              "greek": "θύει",
              "english": "sacrifices"
            },
            {
              "greek": "ἱεροῖς",
              "english": "sanctuaries"
            },
            {
              "greek": "θύοντα",
              "english": "sacrificing; participle after perception"
            },
            {
              "greek": "ἑωρακέναι",
              "english": "to have seen; perfect infinitive"
            },
            {
              "greek": "μαντικὴν",
              "english": "divination"
            },
            {
              "greek": "ὀρνίθων",
              "english": "birds"
            }
          ],
          "greek": "Ὁ Σωκράτης ἀποκρίνεται ὅτι τοῖς θεοῖς θύει καὶ ἐν τοῖς κοινοῖς ἱεροῖς. λέγει δὲ πολλοὺς αὐτὸν θύοντα ἑωρακέναι. οὐκ ἀρκεῖ μόνον φάναι «θεοὺς νομίζω», ἀλλὰ τὰ ἔργα μάρτυρας παρέχει. περὶ δὲ τοῦ δαιμονίου σημεῖου τὴν μαντικὴν παραβάλλει. καὶ οἱ ἄλλοι γὰρ διὰ φωνῶν καὶ ὀρνίθων σημεῖα παρὰ τῶν θεῶν ζητοῦσιν."
        },
        {
          "gloss": [
            {
              "greek": "ἐνταῦθα",
              "english": "here"
            },
            {
              "greek": "σημαίνειν",
              "english": "to give signs"
            },
            {
              "greek": "παραδίδωσιν",
              "english": "transmits"
            },
            {
              "greek": "ὑποκείμενόν",
              "english": "subject; supported grammatical term"
            },
            {
              "greek": "ἀποκρίσει",
              "english": "response"
            }
          ],
          "greek": "Ὁ μὲν κατήγορος καινὰ εἰσφέρειν αὐτὸν λέγει, ὁ δὲ Σωκράτης τὴν ἑαυτοῦ πρᾶξιν ταῖς τῶν ἄλλων συγκρίνει. ἐνταῦθα δεῖ τὸν ἀναγιγνώσκοντα δύο φωνὰς διακρίνειν. ὁ Ξενοφῶν γράφει ὅτι ὁ Σωκράτης φησὶ τοὺς θεοὺς αὐτῷ σημαίνειν. ὁ συγγραφεὺς τὸν λόγον παραδίδωσιν· ὁ Σωκράτης τὴν ἀπόκρισιν ποιεῖται· οἱ θεοὶ τῆς ἐν τῇ ἀποκρίσει πράξεως ὑποκείμενόν εἰσιν."
        },
        {
          "gloss": [
            {
              "greek": "Μέλητον",
              "english": "Meletus"
            },
            {
              "greek": "χρηστοῦ",
              "english": "good"
            },
            {
              "greek": "πονηρὸν",
              "english": "bad"
            },
            {
              "greek": "πεποίηκεν",
              "english": "has made"
            },
            {
              "greek": "βλάβην",
              "english": "harm"
            },
            {
              "greek": "ἀποδεικτέον",
              "english": "must be demonstrated"
            }
          ],
          "greek": "Περὶ δὲ τῶν νέων ὁ Σωκράτης τὸν Μέλητον ἐρωτᾷ. φησὶ δεῖν δηλοῦν τίνα αὐτὸς ἐκ χρηστοῦ πονηρὸν πεποίηκεν. οὐ γὰρ τὴν συνουσίαν μόνον ἀλλὰ τὴν βλάβην ἀποδεικτέον εἶναι. ὁ δὲ Μέλητος λέγει τοὺς νέους αὐτῷ μᾶλλον πείθεσθαι ἢ τοῖς γονεῦσιν. ὁ Σωκράτης οὖν περὶ παιδείας καὶ ἐπιστήμης ἀποκρίνεται, οὐ τὴν ἐρώτησιν σιωπῇ παρέρχεται."
        },
        {
          "gloss": [
            {
              "greek": "ὑγιείας",
              "english": "health"
            },
            {
              "greek": "ἰατρῷ",
              "english": "doctor"
            },
            {
              "greek": "ἐπισταμένῳ",
              "english": "knowing"
            },
            {
              "greek": "ἀτιμάζομεν",
              "english": "we dishonor"
            },
            {
              "greek": "πιστῶς",
              "english": "faithfully"
            },
            {
              "greek": "συγχωρῶμεν",
              "english": "concede; subjunctive"
            }
          ],
          "greek": "Ὅταν γὰρ περὶ ὑγιείας ζητῶμεν, τῷ ἰατρῷ πειθόμεθα· περὶ δὲ πορείας τῷ τὴν ὁδὸν ἐπισταμένῳ. οὐ διὰ τοῦτο τοὺς γονέας ἀτιμάζομεν. οὕτως ὁ Σωκράτης ἀξιοῖ τὴν παιδείαν κρίνεσθαι. ὁ δὲ ἀναγιγνώσκων ἐξετάζει εἰ τὸ παράδειγμα πάντα τὰ περὶ τῶν νέων λύει. τὸν λόγον πιστῶς ἀναφέρειν δεῖ, καὶ ὅταν μὴ πάντα αὐτῷ συγχωρῶμεν."
        },
        {
          "gloss": [
            {
              "greek": "κατακρίνεται",
              "english": "is convicted"
            },
            {
              "greek": "τιμὴν",
              "english": "penalty assessment here"
            },
            {
              "greek": "ἀντιτιμᾶσθαι",
              "english": "to propose a counterpenalty"
            },
            {
              "greek": "ὁμολογίαν",
              "english": "admission"
            },
            {
              "greek": "ἀδικίας",
              "english": "wrongdoing"
            },
            {
              "greek": "συνάπτειν",
              "english": "to join"
            }
          ],
          "greek": "Οἱ δικασταὶ οὐ πάντες πείθονται, καὶ ὁ Σωκράτης κατακρίνεται. ὁ Ξενοφῶν διηγεῖται ὅτι ὁ ἀνὴρ οὐκ ἐθέλει τιμὴν ἑαυτῷ θανάτου ἀντιτιμᾶσθαι· νομίζει γὰρ τοῦτο ὁμολογίαν ἀδικίας εἶναι. τὸν τοῦ Ξενοφῶντος λόγον ἐνταῦθα ἀναγιγνώσκομεν. ἄλλα βιβλία ἄλλους λόγους παραδίδωσιν, καὶ οὐ δεῖ αὐτοὺς εἰς μίαν ἀπολογίαν ἄνευ σημείου συνάπτειν."
        },
        {
          "gloss": [
            {
              "greek": "λυποῦνται",
              "english": "grieve"
            },
            {
              "greek": "διαφυλάττει",
              "english": "maintains"
            },
            {
              "greek": "προτιμῶντα",
              "english": "preferring"
            },
            {
              "greek": "λανθάνωμεν",
              "english": "escape notice; subjunctive"
            },
            {
              "greek": "αἰτιᾶται",
              "english": "alleges"
            },
            {
              "greek": "αἰτοῦσιν",
              "english": "demand"
            }
          ],
          "greek": "Οἱ φίλοι λυποῦνται, ὁ δὲ Σωκράτης τὴν ἑαυτοῦ γνώμην διαφυλάττει. ὁ συγγραφεὺς δείκνυσιν αὐτὸν οὐ τὸ ζῆν μόνον ἀλλὰ τὸ καλῶς ζῆν προτιμῶντα. ἡμεῖς δὲ τὸν λόγον ἀναφέροντες μὴ λανθάνωμεν τὸν ἀκούοντα περὶ τοῦ τίς λέγει. ὁ κατήγορος αἰτιᾶται, ὁ Σωκράτης ἀποκρίνεται, ὁ Ξενοφῶν ἐξηγεῖται, ὁ δὲ ἀναγιγνώσκων κρίνει. ἐν τούτῳ καὶ ἡ γραμματικὴ καὶ ἡ δικαιοσύνη ἀκρίβειαν αἰτοῦσιν."
        }
      ],
      "translation": "Xenophon narrates Socrates’ defense and sets out the accusations. The accuser says that Socrates does not acknowledge the city’s gods, introduces new divine things, and corrupts the young. These are accusations, not matters already accepted by the reader. Let us therefore first hear precisely what each person says, and then how Socrates replies.\n\nSocrates replies that he sacrifices to the gods, including at public sanctuaries. He says that many have seen him sacrificing. He does not merely say “I acknowledge gods,” but supplies deeds as witnesses. Concerning the divine sign, he draws a comparison with divination. Other people too seek signs from the gods through voices and birds.\n\nThe accuser says that he introduces novelties, while Socrates compares his own practice with that of others. Here the reader must distinguish two voices. Xenophon writes that Socrates says that the gods give him signs. The writer transmits the account; Socrates makes the response; the gods are the subject of the action within that response.\n\nConcerning the young, Socrates questions Meletus. He says that it must be made clear whom he has turned from good to bad. The harm, not simply the association, must be demonstrated. Meletus says that the young obey Socrates more than their parents. Socrates therefore responds about education and expertise; he does not pass over the question in silence.\n\nWhenever we investigate health, we obey the doctor; concerning a journey, we follow someone who knows the road. We do not thereby dishonor our parents. Socrates asks that education be judged in this way. The reader examines whether the example resolves every question concerning the young. We must report the argument faithfully even when we do not concede everything to it.\n\nNot all the jurors are persuaded, and Socrates is convicted. Xenophon relates that Socrates is unwilling to propose a counterpenalty in place of death: he considers this an admission of wrongdoing. We are reading Xenophon’s account here. Other works transmit other speeches, and we should not join them into a single defense without indicating the change.\n\nThe friends grieve, but Socrates maintains his own judgment. The writer depicts him as preferring not merely living but living well. When we report the argument, let us not leave the listener unaware of who is speaking. The accuser alleges, Socrates replies, Xenophon explains, and the reader judges. Here both grammar and justice demand precision.\n",
      "introduction": [
        "Xenophon, Apology 10–26, selected connected passages. 369 Greek words in 7 paragraphs.",
        "A connected teaching adaptation of Xenophon’s Apology 10–26. Present reporting frames and transitions are composed for instruction. Plato’s courtroom speeches and proposed penalties are not inserted. The death scene belongs to the separate Culture/History discussion of Plato’s Phaedo.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "notesMarkdown": "A connected teaching adaptation of Xenophon’s Apology 10–26. Present reporting frames and transitions are composed for instruction. Plato’s courtroom speeches and proposed penalties are not inserted. The death scene belongs to the separate Culture/History discussion of Plato’s Phaedo.",
      "sourceCitation": "Xenophon, Apology 10–26, selected connected passages. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "audioPlaceholder": "Reading audio has not yet been recorded."
    },
    "replacement": {
      "title": "Τί φησιν ὁ Σωκράτης;",
      "audioPlaceholder": "Reading audio has not yet been recorded.",
      "introduction": [
        "Xenophon, Apology 10–26, selected connected passages. 400 Greek words in 7 paragraphs.",
        "The son retells earlier testimony before the exchange with Meletus in Xenophon’s Apology 10–26. The family conversation and the example of a guide on a journey are invented.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "paragraphs": [
        {
          "greek": "Ὁ νεανίας προσκύπτει πρὸς τὸ οὖς τοῦ πατρὸς ᾧ ἄμεινον ἀκούει. «φησὶ χρῆναι ἡμᾶς σκοπεῖν εἰ ἀληθῆ ὁ θεὸς περὶ αὐτοῦ εἴρηκεν.» «ἀλλ᾽ ἄνωθεν ἄρξαι,» ὑποφθέγγεται ὁ πατήρ· «οὐδὲ γὰρ τὰ ἡμίση τῆς κατηγορίας ἤκουσα. πιστῶς οὖν μοι ἀνάφερε ἃ ἑκάτερος λέγει· ἃ δὲ αὐτὸς οἴει, ταῦτα ἐρεῖς ἐπειδὰν οἴκαδε ἔλθωμεν.»",
          "gloss": [
            {
              "greek": "προσκύπτει",
              "english": "leans close"
            },
            {
              "greek": "οὖς",
              "english": "ear"
            },
            {
              "greek": "ἄνωθεν",
              "english": "from the beginning"
            },
            {
              "greek": "ὑποφθέγγεται",
              "english": "says quietly"
            },
            {
              "greek": "τὰ ἡμίση",
              "english": "half"
            },
            {
              "greek": "κατηγορίας",
              "english": "accusation"
            },
            {
              "greek": "πιστῶς",
              "english": "faithfully"
            },
            {
              "greek": "ἀνάφερε",
              "english": "report"
            }
          ]
        },
        {
          "greek": "«Μέλητος μὲν τοίνυν φησὶ Σωκράτη οὓς ἡ πόλις νομίζει θεοὺς οὐ νομίζειν, ἕτερα δὲ δαιμόνια καινὰ εἰσφέρειν καὶ τοὺς νέους διαφθείρειν. ὁ δὲ Σωκράτης ἐρωτᾷ πῶς ἂν λέγοι Μέλητος αὐτὸν τοὺς θεοὺς οὐ τιμᾶν, ἐπεὶ τοσοῦτοι ἑωράκασιν αὐτὸν ἐπὶ τῶν δημοσίων βωμῶν καὶ ἐν τοῖς κοινοῖς ἱεροῖς θύοντα. καὶ αὐτῷ φησι Μελήτῳ ἐξεῖναι τότε ἰδεῖν αὐτὸν θύοντα.»",
          "gloss": [
            {
              "greek": "νομίζει",
              "english": "acknowledges"
            },
            {
              "greek": "δαιμόνια",
              "english": "divine beings"
            },
            {
              "greek": "εἰσφέρειν",
              "english": "to introduce"
            },
            {
              "greek": "διαφθείρειν",
              "english": "to corrupt"
            },
            {
              "greek": "ἑωράκασιν",
              "english": "have seen"
            },
            {
              "greek": "βωμῶν",
              "english": "altars"
            },
            {
              "greek": "ἱεροῖς",
              "english": "sanctuaries"
            },
            {
              "greek": "θύοντα",
              "english": "sacrificing"
            }
          ]
        },
        {
          "greek": "«τί δὲ περὶ τῆς φωνῆς ἧς ἀκούει;» «φησὶ τοὺς τῇ μαντικῇ χρωμένους νομίζειν ὅτι οἱ θεοὶ διὰ τῶν ὀρνίθων αὐτοῖς σημαίνουσιν ἃ χρὴ ποιεῖν. τί δή ποτε οὖν, ἐρωτᾷ, τῷ μὲν ὄρνιθος ἀκούσαντι πιστεύουσιν ὅταν λέγῃ ὅτι ὁ θεὸς αὐτὸν ἀποτρέπει, τοῦ δὲ φωνῆς ἀκούσαντος κατηγοροῦσιν ὡς καινὸν δαιμόνιον εἰσφέροντος;» μέλλει τι ἀποκρίνεσθαι ὁ πατήρ, ὁ δὲ τὸν δάκτυλον πρὸς τὰ χείλη προσφέρει. «σῖγα· νῦν γὰρ Μέλητον ἐρωτᾷ.»",
          "gloss": [
            {
              "greek": "μαντικῇ",
              "english": "divination"
            },
            {
              "greek": "χρωμένους",
              "english": "those who practice"
            },
            {
              "greek": "ὀρνίθων",
              "english": "birds"
            },
            {
              "greek": "σημαίνουσιν",
              "english": "give signs"
            },
            {
              "greek": "ἀποτρέπει",
              "english": "warns off"
            },
            {
              "greek": "κατηγοροῦσιν",
              "english": "they accuse"
            },
            {
              "greek": "χείλη",
              "english": "lips"
            },
            {
              "greek": "σῖγα",
              "english": "be quiet"
            }
          ]
        },
        {
          "greek": "ἐνταῦθα δὴ πάντα σαφῶς ἀκούει ὁ γέρων. «εἰπὲ δή μοι, ὦ Μέλητε, τίνα τῶν νέων ἐκ χρηστοῦ πονηρὸν πεποίηκα; τίνα πλείω τοῦ δέοντος πίνειν ἐδίδαξα; τίνα ἀργὸν πεποίηκα;» «ἀλλ᾽ οἶδα τούτους,» φησὶν ὁ Μέλητος, «οὓς πέπεικας σοὶ μᾶλλον ἢ τοῖς γονεῦσι πείθεσθαι.» λαμβάνεται τοῦ καρποῦ τοῦ παιδὸς ὁ πατήρ. «τοῦτ᾽ ἐκεῖνο.»",
          "gloss": [
            {
              "greek": "ἐνταῦθα",
              "english": "at this point"
            },
            {
              "greek": "ἐκ χρηστοῦ",
              "english": "from being upright"
            },
            {
              "greek": "πονηρὸν",
              "english": "bad"
            },
            {
              "greek": "τοῦ δέοντος",
              "english": "than is proper"
            },
            {
              "greek": "ἀργὸν",
              "english": "idle"
            },
            {
              "greek": "πέπεικας",
              "english": "you have persuaded"
            },
            {
              "greek": "πείθεσθαι",
              "english": "to obey"
            },
            {
              "greek": "καρποῦ",
              "english": "wrist"
            }
          ]
        },
        {
          "greek": "«ὁμολογεῖ,» φησὶν ὁ παῖς· «ἀλλὰ περίμενον· περὶ παιδείας μόνης φησὶ τὴν ὁμολογίαν εἶναι. ἐρωτᾷ γὰρ ὁποτέρῳ μᾶλλον πείθῃ, ὅταν περὶ τῆς ὑγιείας κινδυνεύῃς, τῷ πατρὶ ἢ τῷ ἰατρῷ.» «τῷ ἰατρῷ δήπου.» «καὶ ἐν ὁδῷ τῷ τὴν ὁδὸν εἰδότι. ἆρ᾽ οὖν τῇ τοῦ ἰατροῦ ἐπιστήμῃ πιστεύων ἀτιμάζεις τὸν πατέρα;» ἀφίησι τὴν χεῖρα ὁ γέρων. «τοῦτο μὲν συγχωρῶ. ἡδέως δ᾽ ἂν πυθοίμην τίς τοῦτον τῶν υἱέων ἰατρὸν κατέστησεν.»",
          "gloss": [
            {
              "greek": "ὁμολογίαν",
              "english": "admission"
            },
            {
              "greek": "ὁποτέρῳ",
              "english": "which of the two"
            },
            {
              "greek": "ὑγιείας",
              "english": "health"
            },
            {
              "greek": "ἰατρῷ",
              "english": "doctor"
            },
            {
              "greek": "εἰδότι",
              "english": "one who knows"
            },
            {
              "greek": "ἐπιστήμῃ",
              "english": "expertise"
            },
            {
              "greek": "ἀτιμάζεις",
              "english": "you dishonor"
            },
            {
              "greek": "συγχωρῶ",
              "english": "I concede"
            },
            {
              "greek": "κατέστησεν",
              "english": "appointed"
            }
          ]
        },
        {
          "greek": "λέγουσι καὶ ἄλλοι ὑπὲρ Σωκράτους. ψηφίζονται οἱ δικασταί· ἁλίσκεται Σωκράτης. περιίστανται αὐτὸν οἱ φίλοι. ἐρωτᾷ ὁ πατὴρ ὅτου ἀντιτιμῶνται. «οὐκ ἐᾷ αὐτούς,» φησὶν ὁ παῖς· «εἰ γὰρ αὐτός τινος ἀντιτιμῷτο, ὁμολογεῖν ἄν φησιν ἠδικηκέναι.» πάλιν ψηφίζονται οἱ δικασταί· θανάτου τιμῶσιν.",
          "gloss": [
            {
              "greek": "ψηφίζονται",
              "english": "vote"
            },
            {
              "greek": "ἁλίσκεται",
              "english": "is convicted"
            },
            {
              "greek": "περιίστανται",
              "english": "gather around"
            },
            {
              "greek": "ὅτου ἀντιτιμῶνται",
              "english": "what alternative penalty they propose"
            },
            {
              "greek": "οὐκ ἐᾷ",
              "english": "he does not allow"
            },
            {
              "greek": "ἠδικηκέναι",
              "english": "to have done wrong"
            },
            {
              "greek": "θανάτου τιμῶσιν",
              "english": "they impose the death penalty"
            }
          ]
        },
        {
          "greek": "ἐξιόντων δὲ τῶν ἄλλων μένει ὁ νεανίας. «τί λυπῇ, ὦ πάτερ; ᾤμην γάρ σε χαρήσεσθαι.» «ἤκουσάς ποτε ἐμοῦ λέγοντος ὅτι βούλομαι αὐτὸν ἀποθανεῖν;» «οὐ δῆτα.» «μέμνησαι οὖν ἃ Μέλητος περὶ υἱέων καὶ πατέρων ἔλεγεν;» ὁ παῖς θαυμάζων ἀναβλέπει. «ὅλην τὴν ἡμέραν περιέμενον πότε μοι δείξει Μέλητος τίνα σοι βλάβην οὗτος ὁ ἀνὴρ πεποίηκεν. σὺ δὲ παρ᾽ ἐμοὶ ὅλην τὴν ἡμέραν εἱστήκεις ἐπιμελούμενος ὅπως ὁ πατήρ σου ἀκούσεται.»",
          "gloss": [
            {
              "greek": "ἐξιόντων",
              "english": "as they go out"
            },
            {
              "greek": "λυπῇ",
              "english": "you grieve"
            },
            {
              "greek": "χαρήσεσθαι",
              "english": "would be glad"
            },
            {
              "greek": "μέμνησαι",
              "english": "do you remember"
            },
            {
              "greek": "βλάβην",
              "english": "harm"
            },
            {
              "greek": "εἱστήκεις",
              "english": "you stood"
            },
            {
              "greek": "ἐπιμελούμενος",
              "english": "taking care"
            }
          ]
        }
      ],
      "translation": "The young man leans close to his father’s good ear. “He says we ought to examine what the god said about him.” “Begin further back,” his father whispers. “I missed half the accusation. Tell me faithfully what each man says. Leave your own opinions until we get home.”\n\n“Meletus says that Socrates does not acknowledge the gods of the city, that he introduces new divine beings, and that he corrupts the young. Socrates asks how Meletus can say that he does not honor the gods when so many people have seen him sacrifice at the public altars and in the common sanctuaries. He says Meletus himself could have seen him there.”\n\n“And the voice he hears?” “He says that people who practice divination believe the gods give them signs through birds. He asks why anyone who hears a bird should be believed when he reports a warning from a god, while a man who hears a voice is accused of introducing a new divinity.” His father opens his mouth. The son puts a finger to his lips. “Quiet! Now he is asking Meletus a question.”\n\nFor once the old man hears every word. “Name one young man, Meletus, whom I have turned from a good man into a bad one. Whom have I taught to drink too much? Whom have I made idle?” Meletus answers, “I know young men whom you have persuaded to obey you in preference to their parents.” The father grips his son’s wrist. “There!”\n\n“He admits it,” says the son. “Wait. He says his admission concerns education. When your health is in danger, he asks, whose advice do you follow? Your father’s or the doctor’s?” “The doctor’s, of course.” “And on a journey you follow someone who knows the road. Do you dishonor your father when you trust the doctor’s expertise?” The old man loosens his grip. “I concede that. I should still like to know who made this man a doctor of sons.”\n\nOthers speak in Socrates’ defense. The judges cast their votes. Socrates is found guilty. His friends gather round him, and the father asks what penalty they propose. “He won’t let them propose one,” the son tells him. “He says that if he proposed a penalty himself he would be admitting that he had done wrong.” The judges vote again. The sentence is death.\n\nThe young man stays where he is as the court empties. “Why do you grieve, Father? I thought you would be pleased.” “Did you hear me ask for his death?” “No.” “Do you remember what Meletus said about sons and their fathers?” The young man looks up. “All day I have been waiting for Meletus to show me the harm this man has done you. And all day you have stood here, making sure your father could hear.”\n",
      "sourceCitation": "Xenophon, Apology 10–26, selected connected passages. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1171/1171-h/1171-h.htm",
      "notesMarkdown": "The son retells earlier testimony before the exchange with Meletus in Xenophon’s Apology 10–26. The family conversation and the example of a guide on a journey are invented."
    }
  },
  {
    "slug": "lesson-48",
    "prior": {
      "title": "Πῶς κρίνωμεν βίον καὶ πόλιν;",
      "paragraphs": [
        {
          "gloss": [
            {
              "greek": "εὐσεβὴς",
              "english": "pious"
            },
            {
              "greek": "εἴη",
              "english": "was; oblique optative"
            },
            {
              "greek": "ἐγκρατὴς",
              "english": "self-controlled"
            },
            {
              "greek": "γένοιτο",
              "english": "had become; aorist optative"
            },
            {
              "greek": "ἐπαίνου",
              "english": "praise"
            },
            {
              "greek": "ἀναμιμνῄσκεσθαι",
              "english": "to recall"
            }
          ],
          "greek": "Ὁ Ξενοφῶν ἐν τέλει τῶν Ἀπομνημονευμάτων τὸν Σωκράτους βίον ἐξετάζει. οὐ μόνον τὸν θάνατον διηγεῖται, ἀλλὰ πῶς ὁ ἀνὴρ ἔζη καὶ πῶς τοὺς συνόντας ὠφέλει. ἔγραφεν ὅτι ὁ Σωκράτης εὐσεβὴς καὶ δίκαιος εἴη, καὶ τῶν ἡδονῶν ἐγκρατὴς γένοιτο. ταῦτα ἐπαίνου λόγοι εἰσίν· τὸν δὲ ἀναγιγνώσκοντα δεῖ καὶ τὰ τεκμήρια τῆς κρίσεως ἀναμιμνῄσκεσθαι."
        },
        {
          "gloss": [
            {
              "greek": "διηγήσατο",
              "english": "related"
            },
            {
              "greek": "ἀγνοοίη",
              "english": "was unaware; optative"
            },
            {
              "greek": "νομίζοι",
              "english": "regarded; optative"
            },
            {
              "greek": "ἔχοι",
              "english": "was the case; optative"
            },
            {
              "greek": "ἐπιμελοῖτο",
              "english": "was taking account; optative"
            },
            {
              "greek": "ἐσκεμμένος εἴη",
              "english": "had considered; periphrastic perfect optative"
            }
          ],
          "greek": "Περὶ τῆς πρὸ τῆς δίκης συνουσίας ὁ Ἑρμογένης αὐτῷ διηγήσατο. ἔλεγεν ὅτι ὁ Σωκράτης οὐκ ἀγνοοίη τὸν κίνδυνον, ἀλλὰ τὸν βίον ἱκανὴν ἀπολογίαν νομίζοι. ὁ Ἑρμογένης ἠρώτησε πῶς οὕτως ἔχοι καὶ εἰ τῶν δικαστῶν ἐπιμελοῖτο. ὁ δὲ Σωκράτης ἀπεκρίνατο ὅτι περὶ τούτων ἤδη ἐσκεμμένος εἴη. τὸν λόγον τοῦ φίλου ὁ συγγραφεὺς παρέλαβεν."
        },
        {
          "gloss": [
            {
              "greek": "ἀλλάττειν",
              "english": "to change"
            },
            {
              "greek": "ἀναγκαῖόν",
              "english": "necessary"
            },
            {
              "greek": "ἀμφότεροι",
              "english": "both"
            },
            {
              "greek": "μορφὴν",
              "english": "in form; accusative of respect"
            },
            {
              "greek": "μεταβάλλεται",
              "english": "is changed"
            },
            {
              "greek": "δηλοῖ",
              "english": "indicates"
            }
          ],
          "greek": "Ἐν δὲ τῷ λόγῳ οὐ πάντα τὰ ῥήματα ἀλλάττειν ἀναγκαῖόν ἐστιν. ὁ συγγραφεὺς ἔλεγεν ὅτι ὁ Σωκράτης δίκαιός ἐστιν· ὁ συγγραφεὺς ἔλεγεν ὅτι ὁ Σωκράτης δίκαιος εἴη. ἀμφότεροι οἱ λόγοι δυνατοί, ἀλλὰ τὴν μορφὴν διαφέρουσιν. τὸ δὲ ἔλεγεν αὐτὸν δίκαιον εἶναι οὐ τῷ αὐτῷ τρόπῳ μεταβάλλεται. τὸ εἶναι τὸν αὐτὸν χρόνον πρὸς τὸ λέγειν δηλοῖ."
        },
        {
          "gloss": [
            {
              "greek": "ὠφεληκέναι",
              "english": "to have benefited; perfect infinitive"
            },
            {
              "greek": "γέγονεν",
              "english": "has occurred"
            },
            {
              "greek": "διαφέρει",
              "english": "matters here"
            },
            {
              "greek": "θαρροῦντα",
              "english": "being confident"
            },
            {
              "greek": "καταλήξεις",
              "english": "endings"
            },
            {
              "greek": "ἀριθμεῖ",
              "english": "counts"
            }
          ],
          "greek": "Ὁ Ξενοφῶν ἔλεγεν τὸν Σωκράτη τοὺς φίλους ὠφεληκέναι. ἡ ὠφέλεια πρὸ τοῦ λόγου γέγονεν, τὸ δὲ ἔργον ἔτι πρὸς τὴν κρίσιν διαφέρει. ἔγραφεν αὐτὸν μετὰ τὴν κρίσιν θαρροῦντα φαίνεσθαι. ἐνταῦθα δεῖ σκοπεῖν τίς ὠφέλησε, τίς ἔγραψε, καὶ πρὸς τίνα χρόνον ἕκαστον λέγεται. ὁ ἀκριβὴς ἀναγιγνώσκων οὐ τὰς καταλήξεις μόνον ἀριθμεῖ, ἀλλὰ τὰς πράξεις συνάπτει."
        },
        {
          "gloss": [
            {
              "greek": "διαλλαγῆς",
              "english": "reconciliation"
            },
            {
              "greek": "ἐμμένοιεν",
              "english": "abided; optative"
            },
            {
              "greek": "ἠδικήκει",
              "english": "had done wrong; pluperfect"
            },
            {
              "greek": "πίστιν",
              "english": "trust"
            },
            {
              "greek": "βεβαιοῖ",
              "english": "confirms"
            },
            {
              "greek": "εὐπρεπεῖς",
              "english": "plausible, attractive"
            }
          ],
          "greek": "Ἐκ τούτου πρὸς ἕτερον τοῦ Ξενοφῶντος βιβλίον τρεπόμεθα. ἐν τοῖς Ἑλληνικοῖς περὶ τῆς τῶν Ἀθηναίων διαλλαγῆς ἔγραψεν. ἔλεγεν ὅτι οἱ πολῖται τοῖς ὅρκοις ἐμμένοιεν. οὐκ ἔλεγεν ὅτι οὐδεὶς πρότερον ἠδικήκει, ἀλλὰ ὅτι κοινῇ ζῆν ἐπειρῶντο. οὕτω καὶ βίον καὶ πόλιν κρίνοντες ζητοῦμεν ποῖα ἔργα τὴν πίστιν βεβαιοῖ καὶ ποῖοι λόγοι μόνον εὐπρεπεῖς φαίνονται."
        },
        {
          "gloss": [
            {
              "greek": "συνέχεεν",
              "english": "confused"
            },
            {
              "greek": "παρεῖχεν",
              "english": "provided"
            },
            {
              "greek": "ἀφῄρει",
              "english": "removed"
            },
            {
              "greek": "διαφόρων",
              "english": "different"
            },
            {
              "greek": "ἀναφέρειν",
              "english": "to relate"
            }
          ],
          "greek": "Ὁ Κῦρος τὸ χρήσιμον τῷ δικαίῳ συνέχεεν· οἱ κύριοι τῆς οἰκίας τὴν ἐπιμέλειαν ἐζήτουν· οἱ στρατιῶται τὸν στρατηγὸν ἔκρινον. ἐν τῇ πόλει ὁ μὲν νόμος φυλακὴν παρεῖχεν, ὁ δὲ φόβος αὐτὴν ἀφῄρει. ταῦτα οὐ μία ἱστορία ἐστίν, ἀλλὰ πολλὰ παραδείγματα ἐκ διαφόρων βιβλίων. ἕκαστον δεῖ πρὸς τὸν τόπον καὶ τὸν χρόνον καὶ τὸν λέγοντα ἀναφέρειν."
        },
        {
          "gloss": [
            {
              "greek": "προαίρεσιν",
              "english": "choice"
            },
            {
              "greek": "ἀθανασίας",
              "english": "immortality"
            },
            {
              "greek": "προστίθεμεν",
              "english": "we add"
            },
            {
              "greek": "ἐπαινοῖμεν",
              "english": "were to praise; optative"
            },
            {
              "greek": "κρίνοιμεν",
              "english": "would judge; with ἄν"
            },
            {
              "greek": "γενησόμεθα",
              "english": "we shall become"
            }
          ],
          "greek": "Τί οὖν περὶ τῆς ψυχῆς λέγομεν; ἐνταῦθα τὸν τρόπον καὶ τὴν προαίρεσιν ἐξετάζομεν, οὐ λόγους περὶ ἀθανασίας τῷ Ξενοφῶντι προστίθεμεν. ἡ ψυχὴ ἐν ταῖς πράξεσιν ἐξετάζεται· πῶς χρώμεθα τῇ δυνάμει, τίνα ἀκούομεν, καὶ ποίας αἰτίας δεχόμεθα; εἰ μὲν μόνον τοὺς φίλους ἐπαινοῖμεν, οὐκ ἂν δικαίως κρίνοιμεν. ἐὰν δὲ τὰ τεκμήρια σκοπῶμεν, βελτίους κριταὶ γενησόμεθα."
        },
        {
          "gloss": [
            {
              "greek": "αἱρείσθω",
              "english": "let the learner choose"
            },
            {
              "greek": "δηλούτω",
              "english": "let the learner make clear"
            },
            {
              "greek": "συγχωρεῖν",
              "english": "to concede"
            },
            {
              "greek": "γλώττης",
              "english": "language"
            },
            {
              "greek": "μάθησις",
              "english": "learning"
            }
          ],
          "greek": "Τέλος τὴν ἑαυτοῦ κρίσιν ὁ μαθητὴς γράφει. δύο παραδείγματα αἱρείσθω καὶ τὴν μαρτυρίαν ἀκριβῶς δηλούτω. οὐ δεῖ πάντα τῷ Ξενοφῶντι συγχωρεῖν, ἀλλὰ δεῖ πιστῶς ἀναφέρειν ἃ λέγει. οὕτως ὁ λόγος οὐ μόνον τῆς γλώττης ἄσκησις γίνεται, ἀλλὰ καὶ τῆς κρίσεως. ἡ μάθησις τελευτᾷ, ἡ δὲ ζήτησις τοῦ δικαίου ἔτι μένει."
        }
      ],
      "translation": "At the end of the Memorabilia Xenophon examines Socrates’ life. He tells not only of his death, but how the man lived and benefited his companions. He wrote that Socrates was pious and just and had become master of pleasures. These are words of praise; the reader must also recall the evidence for the judgment.\n\nHermogenes told him about the conversation before the trial. He said that Socrates was not unaware of the danger, but regarded his life as a sufficient defense. Hermogenes asked how this could be and whether he was taking the jurors into account. Socrates replied that he had already considered these matters. The writer received his friend’s account.\n\nIn reporting, it is not necessary to change every verb. The writer said that Socrates is just; the writer said that Socrates was just, with an optative. Both reports are possible, but differ in form. “He said that he was just,” using an infinitive, does not change in the same way. The infinitive indicates time simultaneous with the reporting.\n\nXenophon said that Socrates had benefited his friends. The benefit occurred before the report, and the deed still matters for the judgment. He wrote that Socrates appeared confident after the verdict. Here we must consider who benefited others, who wrote, and to what time each statement refers. A careful reader does not merely count endings, but connects actions.\n\nFrom this we turn to another work of Xenophon. In the Hellenica he wrote about the Athenians’ reconciliation. He said that the citizens abided by their oaths. He did not say that no one had previously done wrong, but that they were trying to live together. Thus, in judging both a life and a city, we ask which deeds confirm trust and which statements merely look attractive.\n\nCyrus confused usefulness with justice; household owners sought careful management; soldiers judged their general. In the city law offered protection, but fear removed it. These are not a single history, but many examples from different works. Each must be related to its setting, time, and speaker.\n\nWhat, then, do we say about the soul? Here we examine character and choice; we do not add arguments about immortality to Xenophon. Character is examined through actions: how do we use power, whom do we hear, and what explanations do we accept? If we praised only our friends, we would not judge justly. If we examine the evidence, we shall become better judges.\n\nFinally the learner writes a judgment of their own. Let them choose two examples and make the evidence clear. One need not concede everything to Xenophon, but must report faithfully what he says. Thus the account becomes an exercise not only in language but in judgment. The course ends, but the inquiry into justice remains.\n",
      "introduction": [
        "Xenophon, Memorabilia 4.8.1–11; brief return to Hellenica 2.4.43. 425 Greek words in 8 paragraphs.",
        "A final connected course adaptation drawing on Memorabilia 4.8.1–11 and, in a separately marked comparison, Hellenica 2.4.43. The closing synthesis and questions are course compositions. “Soul” concerns character and ethical life here, not an attribution to Xenophon of Plato’s immortality arguments.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "notesMarkdown": "A final connected course adaptation drawing on Memorabilia 4.8.1–11 and, in a separately marked comparison, Hellenica 2.4.43. The closing synthesis and questions are course compositions. “Soul” concerns character and ethical life here, not an attribution to Xenophon of Plato’s immortality arguments.",
      "sourceCitation": "Xenophon, Memorabilia 4.8.1–11; brief return to Hellenica 2.4.43. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1177/1177-h/1177-h.htm",
      "audioPlaceholder": "Reading audio has not yet been recorded."
    },
    "replacement": {
      "title": "Πῶς κρίνωμεν βίον καὶ πόλιν;",
      "audioPlaceholder": "Reading audio has not yet been recorded.",
      "introduction": [
        "Xenophon, Memorabilia 4.8.1–11; Apology 23, 27–28 and Hellenica 2.4.43. 425 Greek words in 8 paragraphs.",
        "The meeting and shared loaf are invented. The young man from the trial hears about Socrates’ character and the help he gave his friends in Memorabilia 4.8.1–11. The smile and escape story draw on Apology 23, 27–28. The civic oath comes from Hellenica 2.4.43. The last question recalls Lesson 5.",
        "Read once for the argument, then translate paragraph by paragraph. Attempt a complete first translation with uncertainties marked, consult glosses, then revise the sustained passage. Submit your connected English translation using the reading submission box.",
        "The vocabulary panel separates new required entries from review words. Paragraph glosses supply additional reading support; a gloss alone does not make a word or an advanced construction a production requirement."
      ],
      "paragraphs": [
        {
          "greek": "Πολλοῖς δ᾽ ἔτεσιν ὕστερον ὁ τότε τῷ πατρὶ τὰ λεγόμενα ἀπαγγέλλων παρὰ τῷ Ξενοφῶντι ἐκάθητο. ἀναγιγνώσκοντος δ᾽ αὐτοῦ ἃ περὶ τῆς δίκης ἐγεγράφει, «ποῦ σύ,» ἔφη, «εἱστήκεις ὥστε τὸ πρόσωπον τοῦ Σωκράτους ὁρᾶν ὅτε τῆς ψήφου ἤκουσεν;» ὁ δὲ τὸν κάλαμον κατέθηκεν. «πόρρω τῶν Ἀθηνῶν· σὺ γὰρ ἐγγυτέρω ἦσθα ἢ ἐγώ.» «ἀλλ᾽ ἐγὼ τότε ὑπὸ δακρύων μόλις αὐτὸν ἑώρων.» «εὐπρεπής γε ὁ λόγος, πρὶν ἄν τις ἀκριβές τι ἔρηται. πάλιν οὖν ἀρξώμεθα.»",
          "gloss": [
            {
              "greek": "ἀπαγγέλλων",
              "english": "reporting"
            },
            {
              "greek": "ἀναγιγνώσκοντος",
              "english": "as he read aloud"
            },
            {
              "greek": "ἐγεγράφει",
              "english": "had written"
            },
            {
              "greek": "εἱστήκεις",
              "english": "you were standing"
            },
            {
              "greek": "ψήφου",
              "english": "verdict"
            },
            {
              "greek": "κάλαμον",
              "english": "reed pen"
            },
            {
              "greek": "εὐπρεπής",
              "english": "plausible"
            },
            {
              "greek": "ἀκριβές",
              "english": "precise"
            }
          ]
        },
        {
          "greek": "Ἑρμογένης γὰρ αὐτῷ διηγήσατο ὅτι ἐκ τοῦ δικαστηρίου Σωκράτης ἐξῄει ὥσπερ εἰώθει βαδίζων, ἰδὼν δὲ τοὺς φίλους δακρύοντας ἤρετο εἰ ἄρτι μεμαθήκοιεν ὅτι δεῖ αὐτὸν ἀποθανεῖν. Ἀπολλόδωρος δ᾽ ἔφη χαλεπώτατα φέρειν ὅτι αὐτὸν ὁρῴη ἀδίκως ἀποθνῄσκοντα. ἔφη δὲ ὁ Ἑρμογένης τὸν Σωκράτη καταψήσαντα αὐτοῦ τὴν κεφαλὴν ἐρέσθαι εἰ μᾶλλον ἂν βούλοιτο ὁ φίλτατος Ἀπολλόδωρος δικαίως αὐτὸν ἀποθνῄσκοντα ὁρᾶν. καὶ ἅμα ἐρωτῶντα μειδιᾶν ἔφη ὁ Ἑρμογένης.",
          "gloss": [
            {
              "greek": "διηγήσατο",
              "english": "related"
            },
            {
              "greek": "ἐξῄει",
              "english": "was going out"
            },
            {
              "greek": "εἰώθει",
              "english": "was accustomed"
            },
            {
              "greek": "μεμαθήκοιεν",
              "english": "they had learned, perfect optative"
            },
            {
              "greek": "ὁρῴη",
              "english": "he saw, optative in a report"
            },
            {
              "greek": "καταψήσαντα",
              "english": "having stroked"
            },
            {
              "greek": "ἐρέσθαι",
              "english": "to have asked"
            },
            {
              "greek": "μειδιᾶν",
              "english": "to smile"
            }
          ]
        },
        {
          "greek": "«τοῦτο γράψον· μικροῦ γὰρ ἐπελάθου τοῦ μειδιάματος.» ὁ δὲ ὀλίγα γράψας προσέθηκεν ὅτι ὕστερον τῶν φίλων βουλομένων αὐτὸν ἐκκλέψαι ἤρετο ὁ Σωκράτης εἴ τινα εἰδεῖεν τόπον ἔξω τῆς Ἀττικῆς ἔνθα ὁ θάνατος αὐτὸν οὐχ εὑρήσει.",
          "gloss": [
            {
              "greek": "μικροῦ",
              "english": "almost"
            },
            {
              "greek": "μειδιάματος",
              "english": "smile"
            },
            {
              "greek": "προσέθηκεν",
              "english": "added"
            },
            {
              "greek": "ἐκκλέψαι",
              "english": "to smuggle out"
            },
            {
              "greek": "εἰδεῖεν",
              "english": "they knew, optative"
            },
            {
              "greek": "ἔνθα",
              "english": "where"
            }
          ]
        },
        {
          "greek": "«περὶ δὲ τῆς ἀθανασίας τῆς ψυχῆς τί ἔλεγεν;» «ταῦτα μὲν ἐκεῖνον ἐρωτητέον ὅστις αὐτοῦ περὶ τούτων ἤκουσεν. οἵαν δὲ ψυχὴν εἶχεν, ἐρῶ ἃ αὐτὸς εἶδον. ᾔδειν αὐτὸν εὐσεβῆ ὄντα καὶ τῶν ἐπιθυμιῶν ἐγκρατῆ. πολλάκις εἶδον ὅλην ἡμέραν φίλῳ συνόντα ὃς οὐδὲν εἶχεν ἀντιδοῦναι. ὅταν οὖν δίκαιον αὐτὸν καλῶ, ἐρώτα ποῖα ἔργα βεβαιοῖ τὸν λόγον.»",
          "gloss": [
            {
              "greek": "ἀθανασίας",
              "english": "immortality"
            },
            {
              "greek": "ἐρωτητέον",
              "english": "one must ask"
            },
            {
              "greek": "ψυχὴν",
              "english": "character"
            },
            {
              "greek": "εὐσεβῆ",
              "english": "pious"
            },
            {
              "greek": "ἐγκρατῆ",
              "english": "in control"
            },
            {
              "greek": "ἀντιδοῦναι",
              "english": "to give in return"
            },
            {
              "greek": "βεβαιοῖ",
              "english": "confirm"
            }
          ]
        },
        {
          "greek": "«ἦ καὶ τὴν πόλιν δικαίαν καλεῖς;» ἀναβλέψας ὁ Ξενοφῶν «πάλιν,» ἔφη, «τὰς ψήφους ἀριθμῶμεν;» «ἀλλὰ τόδε λέγω. ἔφησθα γὰρ μετὰ τὴν στάσιν ὀμόσαι ἀμφοτέρους μὴ μνησικακήσειν, καὶ τὸν δῆμον ἐμμένειν τοῖς ὅρκοις. ὁ δ᾽ ἐμὸς πατὴρ ἔτι καὶ νῦν ἀλλάττει τὴν ὁδόν, ὅταν ἴδῃ τὸν ἡμᾶς ἐξελάσαντα. ποία τις αὕτη ἡ διαλλαγή;»",
          "gloss": [
            {
              "greek": "ἀριθμῶμεν",
              "english": "shall we count"
            },
            {
              "greek": "στάσιν",
              "english": "civil strife"
            },
            {
              "greek": "ὀμόσαι",
              "english": "to have sworn"
            },
            {
              "greek": "μὴ μνησικακήσειν",
              "english": "not to hold past wrongs against others"
            },
            {
              "greek": "ἐμμένειν",
              "english": "to abide by"
            },
            {
              "greek": "ἀλλάττει",
              "english": "changes"
            },
            {
              "greek": "διαλλαγή",
              "english": "reconciliation"
            }
          ]
        },
        {
          "greek": "«ἆρ᾽ ἔχει σοι πίστιν ὁ πατὴρ ὥστε τὸν σῖτον ἐπιτρέπειν πωλεῖν;» «νῦν γε.» «εἰ οὖν ἐκεῖνος πεινῶν ὠνησόμενος ἔλθοι, μηδενὸς ἄρχοντος ὁρῶντος, τί ἂν ποιοίης;» «ἀποδοίην ἂν αὐτῷ τὸ μέτρον.» «οὐκ ἀγνοῶν ὅστις ἐστίν;» «οὐ γὰρ ὤμοσα ἐπιλήσεσθαι τοῦ προσώπου.» «εὖ λέγεις. μὴ οὖν συγχέῃς τὴν λήθην τῶν κακῶν καὶ τὴν τοῦ ἐμμένειν τοῖς ὅρκοις προαίρεσιν.»",
          "gloss": [
            {
              "greek": "πίστιν",
              "english": "trust"
            },
            {
              "greek": "ἐπιτρέπειν",
              "english": "to entrust"
            },
            {
              "greek": "ὠνησόμενος",
              "english": "to buy"
            },
            {
              "greek": "ἀποδοίην ἂν",
              "english": "I would give him"
            },
            {
              "greek": "ἀγνοῶν",
              "english": "being unaware"
            },
            {
              "greek": "συγχέῃς",
              "english": "confuse"
            },
            {
              "greek": "προαίρεσιν",
              "english": "deliberate choice"
            }
          ]
        },
        {
          "greek": "«καλὴ ἡ κατάληξις τοῦ λόγου.» «ῥᾴδιον μὲν τῇ γλώττῃ λέγειν· τί δέ σε ἡ μάθησις ἔργῳ ἤλλαξεν;» εἰσῆλθε παῖς ἄρτον φέρων. ἀνισταμένου δὲ τοῦ ξένου ἀνεμνήσθη ὁ Ξενοφῶν στενωποῦ καὶ βακτηρίας τὴν ὁδὸν ἀποκλειούσης καὶ ἐρωτήσεως ᾗ οὐκ εἶχεν ἀποκρίνασθαι.",
          "gloss": [
            {
              "greek": "κατάληξις",
              "english": "ending"
            },
            {
              "greek": "γλώττῃ",
              "english": "tongue"
            },
            {
              "greek": "μάθησις",
              "english": "learning"
            },
            {
              "greek": "ἤλλαξεν",
              "english": "changed"
            },
            {
              "greek": "ἀνεμνήσθη",
              "english": "recalled"
            },
            {
              "greek": "στενωποῦ",
              "english": "narrow lane"
            },
            {
              "greek": "βακτηρίας",
              "english": "staff"
            }
          ]
        },
        {
          "greek": "«μεῖνον· ποῖ τις ἔρχεται ἄρτον ὠνησόμενος;» «τήμερον ὁ ἄρτος αὐτὸς ἥκει.» «ποῖ δέ, ὅπως ἀγαθὸς γένηται;» ὁ δὲ ἐπισχὼν ἔλαβε τὸν ἄρτον. «ὁ ἡμᾶς ἐξελάσας ἐγγὺς τοῦ πατρός μου οἰκεῖ. οἱ παῖδες αὐτοῦ τεθνᾶσιν. μόνος δειπνεῖ.» διακλάσας δὲ τὸν ἄρτον «ἴωμεν,» ἔφη, «κοινῇ;» λαβὼν τὸ ἥμισυ ὁ Ξενοφῶν «σὺ ἡγοῦ,» ἔφη.",
          "gloss": [
            {
              "greek": "μεῖνον",
              "english": "wait"
            },
            {
              "greek": "ποῖ",
              "english": "where to"
            },
            {
              "greek": "τήμερον",
              "english": "today"
            },
            {
              "greek": "ἐπισχὼν",
              "english": "after pausing"
            },
            {
              "greek": "τεθνᾶσιν",
              "english": "have died"
            },
            {
              "greek": "διακλάσας",
              "english": "breaking in two"
            },
            {
              "greek": "κοινῇ",
              "english": "together"
            },
            {
              "greek": "ἡγοῦ",
              "english": "lead the way"
            }
          ]
        }
      ],
      "translation": "Years later the young man who had listened for his father sat beside Xenophon. As Xenophon read aloud his account of the trial, his visitor stopped him. “Where were you standing that you could see Socrates’ face when he heard the sentence?” Xenophon laid down his pen. “I was a long way from Athens. You were closer than I was.” “By then I could hardly see him for the tears in my eyes.” “Well, a tale can sound plausible enough until someone asks a precise question. Let us begin again.”\n\nHermogenes had told him that, as they left the court, Socrates walked with his usual easy step. When he saw his friends in tears, he asked whether they had only just learned that he must die. Apollodorus said that what grieved him most was to see Socrates put to death unjustly. Socrates stroked his head. Would his dear Apollodorus have preferred to see him put to death justly? And as he asked it, Hermogenes said, he smiled.\n\n“Put that down,” the young man said. “You nearly left out the smile.” Xenophon wrote a few words. He added that when his friends later offered to help him escape, Socrates had asked whether they knew of any place beyond the borders of Attica where death could not find him.\n\n“And what did he say about the immortality of the soul?” “On that subject you must ask someone who heard him speak of it. I can tell you what I saw of his character. I knew a pious man who could master his own desires. I saw him give whole days to a friend who could give him nothing in return. When I call him just, I want you to ask what deeds confirm my judgment.”\n\n“And would you call Athens just?” Xenophon looked up. “Shall we count the votes again?” “I mean this. You told me that after the fighting the two sides swore to let old grievances rest. You said the people had kept their oath. My father still changes his path when he sees the man who drove us into exile. What kind of reconciliation is that?”\n\n“Does your father trust you to sell his grain?” “He does now.” “Suppose that man came to buy some. You have the grain. He is hungry. No magistrate is watching. What will you do?” “Give him his measure.” “Even if you remember his face?” “I never promised to forget his face.” “Precisely. Take care lest you confuse forgetting a wrong with choosing to keep an oath.”\n\nThe young man looked down at the page. “That makes a fine ending.” “The words come easily to your tongue,” said Xenophon. “Has all this learning changed what you do?” A boy came in with bread for their supper. The young man rose, and Xenophon remembered a narrow lane, a staff across his path, and a question he had been unable to answer.\n\n“Wait a moment. Where does a man go to get bread?” “Today, it seems, the bread comes to him.” “And where does he go to become a good man?” The young man stood thinking. Then he picked up the loaf. “The man who drove us out lives near my father. His sons are dead. He eats alone.” He broke the loaf in two. “Shall we go together?” Xenophon took half the bread. “You lead the way.”\n",
      "sourceCitation": "Xenophon, Memorabilia 4.8.1–11; Apology 23, 27–28 and Hellenica 2.4.43. Independently composed course adaptation, not a verbatim quotation. https://www.gutenberg.org/files/1177/1177-h/1177-h.htm",
      "notesMarkdown": "The meeting and shared loaf are invented. The young man from the trial hears about Socrates’ character and the help he gave his friends in Memorabilia 4.8.1–11. The smile and escape story draw on Apology 23, 27–28. The civic oath comes from Hellenica 2.4.43. The last question recalls Lesson 5."
    }
  }
]$data$::jsonb) LOOP
  old_r := entry->'prior';
  new_r := entry->'replacement';
  SELECT id INTO STRICT lid FROM public.lessons WHERE slug=entry->>'slug' FOR UPDATE;
  SELECT content->'reading',version INTO STRICT current_r,prior_version
    FROM public.lesson_content_overrides WHERE lesson_id=lid FOR UPDATE;
  IF current_r IS DISTINCT FROM old_r AND current_r IS DISTINCT FROM new_r THEN
    RAISE EXCEPTION 'Override drift in %',entry->>'slug';
  END IF;
  SELECT b.id,b.content->'value' INTO STRICT bid,actual
    FROM public.lesson_content_blocks b JOIN public.lesson_segments s ON s.id=b.segment_id
    WHERE s.lesson_id=lid AND b.content->>'kind'='reading' AND b.content->>'source'='lesson_publish' FOR UPDATE OF b;
  IF current_r IS DISTINCT FROM actual THEN RAISE EXCEPTION 'Block drift in %',lid; END IF;
  SELECT id INTO STRICT rid FROM public.readings WHERE lesson_id=lid AND title=current_r->>'title'
    AND greek_text=(SELECT string_agg(p->>'greek',E'\n\n' ORDER BY i) FROM jsonb_array_elements(current_r->'paragraphs') WITH ORDINALITY a(p,i))
    AND translation=current_r->>'translation' AND source_citation=current_r->>'sourceCitation'
    AND notes_markdown=current_r->>'notesMarkdown' FOR UPDATE;
  PERFORM 1 FROM public.reading_glosses WHERE reading_id=rid FOR UPDATE;
  SELECT jsonb_object_agg((i-1)*1000+j-1,g) INTO expected
    FROM jsonb_array_elements(current_r->'paragraphs') WITH ORDINALITY a(p,i),
    jsonb_array_elements(p->'gloss') WITH ORDINALITY b(g,j);
  SELECT jsonb_object_agg(sort_order,jsonb_build_object('greek',greek,'english',english)) INTO actual
    FROM public.reading_glosses WHERE reading_id=rid AND lesson_id=lid AND source='lesson_reading_gloss';
  IF expected IS DISTINCT FROM actual THEN RAISE EXCEPTION 'Gloss drift in %',lid; END IF;
  IF current_r=new_r THEN CONTINUE; END IF;
  INSERT INTO public.lesson_content_versions(lesson_id,content,version,note)
    SELECT lid,content,prior_version,'Before dramatic readings, Lessons 45–48' FROM public.lesson_content_overrides WHERE lesson_id=lid;
  UPDATE public.lesson_content_overrides SET content=jsonb_set(content,'{reading}',new_r),version=prior_version+1,updated_at=now() WHERE lesson_id=lid;
  UPDATE public.lesson_content_blocks SET content=jsonb_set(content,'{value}',new_r),updated_at=now() WHERE id=bid;
  UPDATE public.readings SET greek_text=(SELECT string_agg(p->>'greek',E'\n\n' ORDER BY i) FROM jsonb_array_elements(new_r->'paragraphs') WITH ORDINALITY a(p,i)),
    translation=new_r->>'translation',source_citation=new_r->>'sourceCitation',notes_markdown=new_r->>'notesMarkdown' WHERE id=rid;
  FOR item IN SELECT (i-1)*1000+j-1 AS pos,g->>'greek' AS gr,g->>'english' AS en
    FROM jsonb_array_elements(new_r->'paragraphs') WITH ORDINALITY a(p,i),
    jsonb_array_elements(p->'gloss') WITH ORDINALITY b(g,j)
  LOOP
    slot:=item.pos;
    UPDATE public.reading_glosses SET greek=item.gr,english=item.en,display_form=item.gr,lemma=item.gr,updated_at=now()
      WHERE reading_id=rid AND lesson_id=lid AND sort_order=slot AND source='lesson_reading_gloss';
    IF NOT FOUND THEN
      INSERT INTO public.reading_glosses(lesson_id,reading_id,greek,english,lemma,display_form,part_of_speech,morphology,source,sort_order)
      VALUES(lid,rid,item.gr,item.en,item.gr,item.gr,'Reading gloss','{}','lesson_reading_gloss',slot);
    END IF;
  END LOOP;
 END LOOP;
END
$narrative$;
COMMIT;
